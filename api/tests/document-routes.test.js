import { withActionFlows } from "./reuse/flow-runtime.js";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import test from "node:test";
import { registerApi } from "../index.js";

test("publishing attributes the document to authenticated claims", async () => {
    let publishInput;
    let putHandler;
    const router = {
        get() {},
        post() {},
        put(path, handler) {
            if (path.endsWith("/terms-of-service")) putHandler = handler;
        },
    };
    const ctx = {
        getCapability(name) {
            if (name === "auth:requireAuth") {
                return () => ({ sub: "admin-account", role: "admin" });
            }
            if (name === "db:executor") {
                return { async ensureTable() {} };
            }
            if (name === "docs:versionStore") {
                return {
                    createStore: () => ({
                        async ensureSchema() {},
                        async getLatest() {},
                        async publish(input) {
                            publishInput = input;
                            return {
                                ...input,
                                markdown: input.content,
                                version: "version-1",
                                published_at: "2026-09-13T00:00:00.000Z",
                            };
                        },
                    }),
                };
            }
            assert.fail(`Unexpected capability: ${name}`);
        },
        log() {},
    };
    registerApi(router, withActionFlows(ctx));

    const request = Readable.from([JSON.stringify({ markdown: "# Terms" })]);
    const response = {
        writableEnded: false,
        writeHead(status) {
            this.status = status;
        },
        end(body) {
            this.body = JSON.parse(body);
            this.writableEnded = true;
        },
    };
    await putHandler(request, response);

    assert.equal(response.status, 200);
    assert.equal(publishInput.actorId, "admin-account");
    assert.equal(publishInput.content, "# Terms");
    assert.equal(response.body.data.markdown, "# Terms");
});

test("public document index lists only published document metadata", async () => {
    let publicIndexHandler;
    const router = {
        get(path, handler) {
            if (path === "/api/v1/modules/terms-of-service/public") {
                publicIndexHandler = handler;
            }
        },
        post() {},
        put() {},
    };
    const ctx = {
        getCapability(name) {
            if (name === "auth:requireAuth") return () => null;
            if (name === "db:executor") return { async ensureTable() {} };
            if (name === "docs:versionStore") {
                return {
                    createStore: () => ({
                        async ensureSchema() {},
                        async getLatest(slug) {
                            if (slug === "eula") return null;
                            return {
                                slug,
                                version: `${slug}-version`,
                                content: `# ${slug}`,
                                published_at: "2026-09-15T00:00:00.000Z",
                            };
                        },
                    }),
                };
            }
            assert.fail(`Unexpected capability: ${name}`);
        },
    };
    registerApi(router, withActionFlows(ctx));

    const response = {
        writeHead(status) {
            this.status = status;
        },
        end(body) {
            this.body = JSON.parse(body);
        },
    };
    await publicIndexHandler({}, response);

    assert.equal(response.status, 200);
    assert.deepEqual(
        response.body.data.map((document) => document.slug),
        ["terms-of-service", "privacy-policy"],
    );
    assert.ok(
        response.body.data.every(
            (document) => !Object.hasOwn(document, "markdown"),
        ),
    );
});

test("consent comparison runs the published flow and hooks for the authenticated account", async () => {
    const flowId = "terms-of-service:consentDiff";
    const hookIds = [];
    let comparisonHandler;
    const router = {
        get(path, handler) {
            if (path.endsWith("/consent-diff/terms-of-service"))
                comparisonHandler = handler;
        },
        post() {},
        put() {},
    };
    const ctx = withActionFlows({
        getCapability(name) {
            if (name === "auth:requireAuth")
                return () => ({ sub: "account-1", role: "user" });
            if (name === "db:executor")
                return {
                    async ensureTable() {},
                    async executeCommand(command) {
                        assert.deepEqual(command.where, [
                            { column: "account_id", value: "account-1" },
                        ]);
                        return { rows: [{ terms_version: "accepted" }] };
                    },
                };
            if (name === "docs:versionStore")
                return {
                    createStore: () => ({
                        async ensureSchema() {},
                        async getLatest(slug) {
                            return slug === "terms-of-service"
                                ? {
                                      slug,
                                      version: "latest",
                                      content: "# Terms",
                                  }
                                : null;
                        },
                        async diff(fromVersion, toVersion) {
                            return { fromVersion, toVersion };
                        },
                    }),
                };
            assert.fail(`Unexpected capability: ${name}`);
        },
    });
    const extend = ctx.flow.extend;
    ctx.flow.extend = (id, stage, hook, handler) => {
        if (id === flowId) hookIds.push(hook.id);
        return extend(id, stage, hook, handler);
    };
    registerApi(router, ctx);

    const stages = ["validate", "execute", "present"];
    assert.deepEqual(
        hookIds,
        stages.map((stage) => `${flowId}.${stage}`),
    );
    let presented;
    ctx.flow.extend(
        flowId,
        "present",
        { id: "test:consentComparison" },
        (stage) => {
            presented = stage.data.result;
        },
    );
    const response = {
        writeHead(status) {
            this.status = status;
        },
        end(body) {
            this.body = JSON.parse(body);
        },
    };
    await comparisonHandler({}, response);

    assert.equal(response.status, 200);
    assert.deepEqual(presented, {
        fromVersion: "accepted",
        toVersion: "latest",
    });
    assert.deepEqual(response.body, { data: presented });
    assert.deepEqual(
        ctx.executions,
        stages.map((stage) => `${flowId}:${stage}`),
    );
});
