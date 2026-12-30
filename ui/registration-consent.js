import { normalizeTranslationResolver } from "./reuse/translation-resolver.js";
import { openConsentDialog } from "./consent-dialog.js";
import { importReuseModule, uiCtx } from "./reuse/resources.js";

const { apiFetch } = await importReuseModule("api-client.js");

export async function prepareRegistration({ i18n: hostI18n, signal }) {
    const i18n = normalizeTranslationResolver(hostI18n);
    const response = await apiFetch("/api/v1/modules/terms-of-service/public", {
        signal,
    });
    if (!response.ok) throw new Error("consent_status_unavailable");
    const { data: documents } = await response.json();
    if (!Array.isArray(documents))
        throw new Error("consent_status_unavailable");
    if (documents.length === 0) return {};

    const versions = Object.fromEntries(
        documents.map(({ slug, version }) => [slug, version]),
    );
    const action = await openConsentDialog({
        ctx: uiCtx,
        i18n,
        pendingDocuments: documents,
        signal,
        allowCancel: true,
    });
    return action === "submit" && !signal?.aborted ? versions : false;
}

export async function completeRegistration({ prepared, executeOnboarding }) {
    if (!prepared) throw new Error("consent_required");
    const status = await executeOnboarding(
        "terms-of-service:consent:status",
        {},
    );
    if (!status.required) return;
    await executeOnboarding("terms-of-service:consent:record", {
        accepted: true,
        versions: prepared,
    });
}
