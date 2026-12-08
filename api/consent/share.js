import { createHash } from "node:crypto";

const flowId = "share:loadContent";
const requirementId = "terms-of-service:shareConsent";
const documentTitles = {
    "terms-of-service": "module.terms.of.service.document.terms",
    "privacy-policy": "module.terms.of.service.document.privacy",
    eula: "module.terms.of.service.document.eula",
};

export function registerShareConsent(ctx, { store, ready }) {
    if (!ctx.flow.exists(flowId)) return;
    ctx.flow.extend(
        flowId,
        "checkRequirements",
        { id: requirementId },
        async ({ input }) => {
            if (input.viewer !== "guest") return { status: "allowed" };
            await ready;
            const documents = (await store.listLatest())
                .filter((document) => document.version)
                .map(({ slug, path, version }) => ({
                    path,
                    version,
                    titleKey: documentTitles[slug],
                }));
            if (!documents.length) return { status: "allowed" };
            const revision = createHash("sha256")
                .update(JSON.stringify([input.shareId, documents]))
                .digest("base64url");
            const submitted = input.responses;
            if (
                submitted &&
                Object.hasOwn(submitted, requirementId) &&
                submitted[requirementId] === revision
            ) {
                const log = ctx.log;
                log?.("info", "terms_share_guest_consent_accepted", {
                    component: "terms-of-service",
                    operation: "checkShareConsent",
                    shareId: input.shareId,
                    revision,
                });
                return { status: "allowed" };
            }
            return {
                status: "required",
                requirement: {
                    id: requirementId,
                    challenge: { revision, documents },
                },
            };
        },
    );
}
