import { prepareShareConsentGuide } from "./tutorials/share-consent.js";
import { importReuseModule } from "./reuse/resources.js";

const [{ createI18n }, { openPopup }, { escapeHtml }] = await Promise.all([
    importReuseModule("i18n.js"),
    importReuseModule("popup.js"),
    importReuseModule("escape-html.js"),
]);

export function mountProvider(ctx) {
    const flowId = "share:respondToContentRequirement";
    if (!ctx.flowExists(flowId)) return;
    const id = "terms-of-service:shareConsent";
    ctx.extendFlow(
        flowId,
        "respond",
        { id },
        async ({ input: { requirement, signal } }) => {
            if (requirement.id !== id) return null;
            const { revision, documents } = requirement.challenge;
            const lifetime = signal
                ? AbortSignal.any([ctx.signal, signal])
                : ctx.signal;
            const i18n = await createI18n({
                componentStringBaseUrls: [
                    "/static/modules/terms-of-service/languages",
                ],
            });
            if (lifetime.aborted) return { status: "cancelled" };
            const links = documents.map(
                ({ path, titleKey }) =>
                    `<li><a href="${escapeHtml(path)}" target="_blank" rel="noopener noreferrer">${escapeHtml(i18n.t(titleKey))}</a></li>`,
            );
            let guide;
            try {
                guide = await prepareShareConsentGuide(ctx, lifetime, i18n);
            } catch (error) {
                ctx.capabilities.get("ui:log")?.(
                    "error",
                    "terms_share_consent_tutorial_unavailable",
                    {
                        component: "terms-of-service",
                        errorName: error?.name,
                    },
                );
            }
            let action;
            try {
                action = await openPopup({
                    signal: lifetime,
                    title: i18n.t("module.terms.of.service.consent.title"),
                    body: `<p>${escapeHtml(i18n.t("module.terms.of.service.consent.prompt"))}</p><ul data-guest-consent-documents>${links.join("")}</ul>`,
                    headerActions: guide
                        ? [
                              {
                                  id: "help",
                                  label: i18n.t(
                                      "module.terms.of.service.tutorial.share.title",
                                  ),
                              },
                          ]
                        : [],
                    onOpen: (overlay) => guide?.bind(overlay),
                    async onAction(actionId) {
                        if (actionId !== "help") return true;
                        try {
                            await guide?.start();
                        } catch (error) {
                            const log = ctx.capabilities.get("ui:log");
                            log?.(
                                "error",
                                "terms_share_consent_tutorial_failed",
                                {
                                    component: "terms-of-service",
                                    operation: "startGuestConsentTutorial",
                                    errorName: error?.name,
                                },
                            );
                            ctx.capabilities.get("ui:showToast")?.(
                                i18n.t("ui.tutorial.error"),
                                { variant: "error" },
                            );
                        }
                        return false;
                    },
                    actions: [
                        {
                            id: "accept",
                            label: i18n.t(
                                "module.terms.of.service.consent.accept",
                            ),
                            variant: "confirm",
                        },
                        {
                            id: "cancel",
                            label: i18n.t(
                                "module.terms.of.service.action.cancel",
                            ),
                            variant: "neutral",
                        },
                    ],
                });
            } finally {
                guide?.dispose();
            }
            return action === "accept" && !lifetime.aborted
                ? {
                      status: "ready",
                      response: revision,
                      onSubmitted: () =>
                          ctx.capabilities.get("ui:showToast")?.(
                              i18n.t(
                                  "module.terms.of.service.consent.recorded",
                              ),
                              { variant: "success" },
                          ),
                  }
                : { status: "cancelled" };
        },
    );
}
