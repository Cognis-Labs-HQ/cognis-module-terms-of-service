import assert from "node:assert/strict";
import test from "node:test";

const documents = [
    {
        slug: "terms-of-service",
        path: "/terms-of-service",
        version: "terms-v1",
    },
    { slug: "eula", path: "/eula", version: "eula-v1" },
];
let published = documents;
let popupAction = "submit";
const popups = [];
const styles = [];
const resources = {
    "api-client.js": {
        apiFetch: async (path) => {
            assert.equal(path, "/api/v1/modules/terms-of-service/public");
            return Response.json({ data: published });
        },
    },
    "popup.js": {
        openPopup: async (options) => {
            popups.push(options);
            return popupAction;
        },
    },
    "escape-html.js": { escapeHtml: String },
    "page-styles.js": { ensurePageStylesheet: (path) => styles.push(path) },
};
globalThis[Symbol.for("cognis.uiCtx")] = {
    capabilities: {
        get: (id) =>
            id === "ui:reuse"
                ? {
                      importModule: async (path) => resources[path],
                      loadStylesheet: (path) => styles.push(path),
                  }
                : undefined,
    },
};
const { prepareRegistration, completeRegistration } =
    await import("../registration-consent.js");

test("registration uses the shared styled consent dialog before collecting published versions", async () => {
    const signal = new AbortController().signal;
    const prepared = await prepareRegistration({
        i18n: { translate: String },
        signal,
    });
    assert.deepEqual(prepared, {
        "terms-of-service": "terms-v1",
        eula: "eula-v1",
    });
    const [popup] = popups;
    assert.equal(popup.signal, signal);
    assert.equal(popup.mandatory, true);
    assert.match(
        popup.body,
        /data-consent-document="terms-of-service"[\s\S]*href="\/terms-of-service"/,
    );
    assert.match(
        popup.body,
        /data-consent-document="eula"[\s\S]*href="\/eula"/,
    );
    assert.deepEqual(
        popup.actions.map(({ id }) => id),
        ["cancel", "submit"],
    );
    assert.deepEqual(popup.headerActions ?? [], []);

    const submit = { disabled: false };
    const documentSelections = documents.map(() =>
        Object.assign(new EventTarget(), { checked: false }),
    );
    const overlay = {
        querySelector: (selector) =>
            selector === '[data-popup-action="submit"]' ? submit : null,
        querySelectorAll: (selector) =>
            selector === "[data-consent-document]" ? documentSelections : [],
    };
    popup.onOpen(overlay);
    assert.equal(submit.disabled, true);
    for (const selection of documentSelections) {
        assert.equal(submit.disabled, true);
        selection.checked = true;
        selection.dispatchEvent(new Event("change"));
    }
    assert.equal(submit.disabled, false);
    assert.equal(popup.onAction("submit", overlay), true);
    assert.ok(styles.some((path) => path.endsWith("/styles/legal.css")));
    assert.ok(styles.includes("choice-checkbox.css"));
    assert.ok(styles.includes("state-pill.css"));

    popupAction = "cancel";
    assert.equal(
        await prepareRegistration({ i18n: { translate: String }, signal }),
        false,
    );

    published = [];
    const before = popups.length;
    assert.deepEqual(
        await prepareRegistration({ i18n: { translate: String }, signal }),
        {},
    );
    assert.equal(popups.length, before);
});

test("onboarding records only the versions shown in the registration popup", async () => {
    const calls = [];
    await completeRegistration({
        prepared: { eula: "reviewed-version" },
        async executeOnboarding(operation, input) {
            calls.push({ operation, input });
            return {
                required: true,
                documents: [{ slug: "eula", version: "new-version" }],
            };
        },
    });
    assert.deepEqual(calls, [
        { operation: "terms-of-service:consent:status", input: {} },
        {
            operation: "terms-of-service:consent:record",
            input: { accepted: true, versions: { eula: "reviewed-version" } },
        },
    ]);
    await assert.rejects(
        completeRegistration({ executeOnboarding: () => assert.fail() }),
        /consent_required/,
    );
});

test("completion propagates version conflicts without retrying consent", async () => {
    let writes = 0;
    const conflict = Object.assign(new Error("stale_document_versions"), {
        status: 409,
    });
    await assert.rejects(
        completeRegistration({
            prepared: { eula: "reviewed-version" },
            async executeOnboarding(operation) {
                if (operation.endsWith(":status")) return { required: true };
                writes += 1;
                throw conflict;
            },
        }),
        conflict,
    );
    assert.equal(writes, 1);
});
