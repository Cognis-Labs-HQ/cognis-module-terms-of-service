import { openConsentDialog } from "./consent-dialog.js";
import { prepareShareConsentGuide } from "./tutorials/share-consent.js";
import { importReuseModule } from "./reuse/resources.js";

const { createI18n } = await importReuseModule("i18n.js");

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
                action = await openConsentDialog({
                    ctx,
                    i18n,
                    pendingDocuments: documents,
                    signal: lifetime,
                    guide,
                });
            } finally {
                guide?.dispose();
            }
            return action === "submit" && !lifetime.aborted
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
