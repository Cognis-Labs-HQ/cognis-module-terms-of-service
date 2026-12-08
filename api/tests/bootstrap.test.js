import { createFlowRuntime, withActionFlows } from "./reuse/flow-runtime.js";
import assert from "node:assert/strict";
import test from "node:test";
import { bootstrapModule, uninstallModule } from "../../bootstrap.js";

function context(registrations, published = {}) {
    const database = {
        async ensureTable() {},
        async executeCommand() {
            return { rows: [] };
        },
    };
    return {
        moduleRoot: process.cwd(),
        router: {
            get(path) {
                registrations.api.push(path);
            },
            put(path) {
                registrations.api.push(path);
            },
            post(path) {
                registrations.api.push(path);
            },
        },
        getCapability(name) {
            if (name === "auth:onboarding")
                return {
                    registerOperation(operation) {
                        registrations.onboarding ??= [];
                        registrations.onboarding.push(operation);
                    },
                };
            if (name === "auth:requireAuth") return async () => {};
            if (name === "db:executor") return database;
            if (name === "docs:versionStore") {
                return {
                    createStore: () => ({
                        async ensureSchema() {},
                        async getLatest(slug) {
                            return published[slug] ?? null;
                        },
                        async publish() {},
                        async deleteAll() {},
                    }),
                };
            }
            assert.fail(`Unexpected capability: ${name}`);
        },
        registerStaticDirectory() {},
        registerSpaRoute(route) {
            registrations.pages.push(route);
        },
        registerAdminSection(section) {
            registrations.admin.push(section);
        },
        registerCapabilityProvider(provider) {
            registrations.capabilityProviders ??= [];
            registrations.capabilityProviders.push(provider);
        },
        registerNavbarPlugin(plugin) {
            registrations.plugins.push(plugin);
        },
        registerAuthFooterPlugin(plugin) {
            registrations.authFooterPlugins.push(plugin);
        },
        flow: {
            exists() {
                return false;
            },
        },
        log() {},
    };
}

test("registers the Legal administration section and public pages", () => {
    const registrations = {
        admin: [],
        api: [],
        authFooterPlugins: [],
        pages: [],
        plugins: [],
    };
    bootstrapModule(withActionFlows(context(registrations)));

    assert.equal(
        registrations.admin[0].label,
        "module.terms.of.service.admin.title",
    );
    assert.equal(registrations.admin[0].access.minRole, "admin");
    assert.deepEqual(
        registrations.pages.map((route) => route.base),
        ["/terms-of-service", "/privacy-policy", "/eula"],
    );
    assert.ok(
        registrations.pages.every(
            (route) => route.public === true && route.access === undefined,
        ),
    );
    assert.ok(
        registrations.api.includes(
            "/api/v1/modules/terms-of-service/documents/terms-of-service",
        ),
    );
    assert.ok(
        registrations.api.includes(
            "/api/v1/modules/terms-of-service/public/privacy-policy",
        ),
    );
    assert.ok(
        registrations.api.includes(
            "/api/v1/modules/terms-of-service/consent-diff/terms-of-service",
        ),
    );
    assert.equal(
        registrations.api.some((path) => path.includes(":")),
        false,
    );
    assert.match(registrations.plugins[0].scriptUrl, /consent-enforcement/);
    assert.equal(
        registrations.authFooterPlugins[0].scriptUrl,
        "/static/modules/terms-of-service/auth-footer.js",
    );
});

test("uninstall deletes content only when requested", async () => {
    const commands = [];
    const ctx = {
        getCapability(name) {
            if (name === "docs:versionStore") {
                return {
                    createStore: () => ({
                        async ensureSchema() {
                            commands.push({
                                option: "ENSURE",
                                table: "core_document_versions",
                            });
                        },
                        async deleteAll() {
                            commands.push({
                                option: "DELETE",
                                table: "core_document_versions",
                            });
                        },
                    }),
                };
            }
            return {
                async ensureTable(definition) {
                    commands.push({ option: "ENSURE", table: definition.name });
                },
                async executeCommand(command) {
                    commands.push(command);
                    return { rows: [] };
                },
            };
        },
        log() {},
    };
    await uninstallModule(ctx, { deleteContent: false });
    assert.deepEqual(commands, []);
    await uninstallModule(ctx, { deleteContent: true });
    assert.equal(commands[0].table, "core_document_versions");
    assert.equal(commands[1].table, "terms_of_service_consents");
    assert.equal(commands[2].table, "terms_of_service_consents");
    assert.equal(commands[3].table, "core_document_versions");
});

test("registration advertises only owned scoped consent operations", async () => {
    const registrations = {
        admin: [],
        api: [],
        authFooterPlugins: [],
        pages: [],
        plugins: [],
    };
    const ctx = withActionFlows(context(registrations));
    ctx.registerFlow({
        id: "constructRegistrationUi",
        stages: ["compose-form"],
    });
    bootstrapModule(ctx);
    const result = await ctx.flow.run("constructRegistrationUi", {});
    const descriptor = result.stageResults["compose-form"][0].integrations[0];
    assert.deepEqual(descriptor.onboardingOperations, [
        "terms-of-service:consent:status",
        "terms-of-service:consent:record",
    ]);
    assert.deepEqual(
        registrations.onboarding.map((operation) => operation.id),
        descriptor.onboardingOperations,
    );
});

test("missing onboarding host rejects bootstrap before publishing routes", () => {
    const registrations = {
        admin: [],
        api: [],
        authFooterPlugins: [],
        pages: [],
        plugins: [],
    };
    const ctx = withActionFlows(context(registrations));
    const getCapability = ctx.getCapability;
    ctx.getCapability = (name) =>
        name === "auth:onboarding" ? undefined : getCapability(name);
    assert.throws(() => bootstrapModule(ctx), /auth:onboarding/);
    assert.deepEqual(registrations.api, []);
});

test("publishes only available legal documents through the host guest-consent flow", async () => {
    const host = context(
        { admin: [], api: [], authFooterPlugins: [], pages: [], plugins: [] },
        {
            "terms-of-service": {
                slug: "terms-of-service",
                version: "published-terms",
            },
        },
    );
    const runtime = createFlowRuntime();
    const flowId = "share:loadGuestConsentDocuments";
    runtime.registerFlow({ id: flowId, stages: ["collect"] });
    bootstrapModule({ ...host, ...runtime });
    const result = await runtime.flow.run(flowId);
    assert.deepEqual(result.stageResults.collect.flat(), [
        {
            path: "/terms-of-service",
            version: "published-terms",
            titleKey: "module.terms.of.service.document.terms",
            stringsBaseUrl: "/static/modules/terms-of-service/languages",
        },
    ]);
});
