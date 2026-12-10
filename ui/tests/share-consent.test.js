import test from "node:test";
import assert from "node:assert/strict";

const prompts = [];
const styles = [];
let helpClicked = false;
let activePopup;
let guide;
let starts = 0;
let disposals = 0;
const targets = new Map();
const tutorials = {
    version: 1,
    owner() {
        return {
            async target(id, definition) {
                targets.set(id, definition);
                return { id };
            },
            async register(play) {
                guide = play;
                return {
                    async start() {
                        assert.equal(play.available(), true);
                        starts++;
                    },
                };
            },
            dispose() {
                disposals++;
            },
        };
    },
};

const translations = { t: (key) => key };
const resources = {
    "i18n.js": { createI18n: async () => translations },
    "page-styles.js": { ensurePageStylesheet: async (url) => styles.push(url) },
    "escape-html.js": { escapeHtml: String },
    "popup.js": {
        openPopup: async (options) => {
            prompts.push(options);
            const button = { disabled: false };
            const tick = {
                checked: false,
                addEventListener(_event, callback) {
                    tick.change = callback;
                },
            };
            activePopup = {
                isConnected: true,
                classList: { contains: () => true },
                setAttribute: (name) => {
                    activePopup.marker = name;
                },
                querySelector: (selector) =>
                    selector.includes("submit") ? button : null,
                querySelectorAll: (selector) =>
                    selector === "[data-consent-document]" ? [tick] : [],
            };
            options.onOpen(activePopup);
            assert.equal(options.mandatory, true);
            assert.deepEqual(
                options.actions.map(({ id }) => id),
                ["submit"],
            );
            assert.equal(button.disabled, true);
            tick.checked = true;
            tick.change();
            assert.equal(button.disabled, false);
            assert.equal(await options.onAction("submit", activePopup), true);
            if (helpClicked) {
                assert.deepEqual(
                    options.headerActions.map(({ id }) => id),
                    ["help"],
                );
                assert.equal(await options.onAction("help"), false);
                assert.equal(await options.onAction("help"), false);
            }
            activePopup.isConnected = false;
            return "submit";
        },
    },
};
globalThis[Symbol.for("cognis.uiCtx")] = {
    capabilities: {
        get: () => ({
            importModule: async (name) => resources[name],
            loadStylesheet: async (name) => styles.push(name),
        }),
    },
};
const { mountProvider } = await import("../share-consent.js");

test("the legal provider owns the guest prompt and returns a response only after acceptance", async () => {
    const owner = new AbortController();
    const page = new AbortController();
    const flowId = "share:respondToContentRequirement";
    const id = "terms-of-service:shareConsent";
    const requirement = {
        id,
        challenge: {
            revision: "fixture-revision",
            documents: [
                {
                    path: "/terms-of-service",
                    titleKey: "module.terms.of.service.document.terms",
                },
            ],
        },
    };
    let respond;
    const toasts = [];
    await mountProvider({
        signal: owner.signal,
        capabilities: {
            get: (id) =>
                id === "ui:tutorials"
                    ? tutorials
                    : id === "ui:showToast"
                      ? (...args) => toasts.push(args)
                      : undefined,
        },
        flowExists: (name) => name === flowId,
        extendFlow(flow, stage, hook, handler) {
            assert.equal(flow, flowId);
            assert.equal(stage, "respond");
            assert.equal(hook.id, id);
            respond = (target = requirement) =>
                handler({
                    input: { requirement: target, signal: page.signal },
                });
        },
    });
    assert.equal(await respond({ id: "fixture:other" }), null);
    assert.equal(prompts.length, 0);
    helpClicked = true;
    const decision = await respond();
    assert.equal(decision.status, "ready");
    assert.equal(decision.response, "fixture-revision");
    assert.deepEqual(toasts, []);
    decision.onSubmitted();
    assert.deepEqual(toasts, [
        ["module.terms.of.service.consent.recorded", { variant: "success" }],
    ]);
    assert.match(prompts[0].body, /href="\/terms-of-service"/);
    assert.equal(starts, 2);
    assert.equal(disposals, 1);
    assert.equal(guide.available(), false);
    assert.equal(guide.automatic, false);
    assert.equal(targets.size, 2);
    assert.deepEqual(styles.map((value) => value.split("/").at(-1)).sort(), [
        "choice-checkbox.css",
        "legal.css",
        "state-pill.css",
    ]);
    for (const step of guide.steps) {
        assert.equal(step.highlightNext, true);
        assert.equal(step.popup, `[${activePopup.marker}]`);
        assert.equal(targets.get(step.id).resolve(), null);
    }
    page.abort();
    assert.equal(prompts[0].signal.aborted, true);
    assert.deepEqual(await respond(), { status: "cancelled" });
    assert.equal(prompts.length, 1);
});
