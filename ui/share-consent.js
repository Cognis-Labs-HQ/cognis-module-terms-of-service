import { normalizeTranslationResolver } from "./reuse/translation-resolver.js";
import { openConsentDialog } from "./consent-dialog.js";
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
            const i18n = normalizeTranslationResolver(
                await createI18n({
                    componentStringBaseUrls: [
                        "/static/modules/terms-of-service/languages",
                    ],
                }),
            );
            if (lifetime.aborted) return { status: "cancelled" };
            const action = await openConsentDialog({
                ctx,
                i18n,
                pendingDocuments: documents,
                signal: lifetime,
            });
            return action === "submit" && !lifetime.aborted
                ? {
                      status: "ready",
                      response: revision,
                      onSubmitted: () =>
                          ctx.capabilities.get("ui:showToast")?.(
                              i18n.translate(
                                  "module.terms.of.service.consent.recorded",
                              ),
                              { variant: "success" },
                          ),
                  }
                : { status: "cancelled" };
        },
    );
}
