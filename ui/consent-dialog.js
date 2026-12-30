import { importReuseModule, loadReuseStylesheet } from "./reuse/resources.js";

const [{ openPopup }, { escapeHtml }, { ensurePageStylesheet }] =
    await Promise.all([
        importReuseModule("popup.js"),
        importReuseModule("escape-html.js"),
        importReuseModule("page-styles.js"),
    ]);

export async function openConsentDialog({
    ctx,
    i18n,
    pendingDocuments,
    signal,
    accountActions = false,
    allowCancel = false,
}) {
    await Promise.all([
        ensurePageStylesheet(
            new URL("./styles/legal.css", import.meta.url).href,
        ),
        loadReuseStylesheet("choice-checkbox.css"),
        loadReuseStylesheet("state-pill.css"),
    ]);
    return openPopup({
        signal,
        title: i18n.translate("module.terms.of.service.consent.title"),
        body: `<p>${escapeHtml(i18n.translate("module.terms.of.service.consent.prompt"))}</p>
                <div class="terms-of-service-consent-cards">${pendingDocuments
                    .map(
                        (
                            document,
                        ) => `<label class="terms-of-service-consent-card">
                            <input class="choice-checkbox" type="checkbox" data-consent-document="${escapeHtml(document.slug ?? document.path)}">
                            <div class="terms-of-service-consent-content">
                                <div class="terms-of-service-consent-title"><strong>${escapeHtml(i18n.translate(document.titleKey ?? `module.terms.of.service.document.${document.slug === "terms-of-service" ? "terms" : document.slug === "privacy-policy" ? "privacy" : "eula"}`))}</strong>
                                <span class="state-pill pill-active">${escapeHtml(i18n.translate(`module.terms.of.service.consent.${document.state ?? "new"}`))}</span></div>
                                <div class="terms-of-service-consent-read">${escapeHtml(i18n.translate("module.terms.of.service.consent.read.latest"))} <a href="${escapeHtml(`${document.path}${document.consentedVersion ? "?view=changes" : ""}`)}" target="_blank" rel="noopener noreferrer">${escapeHtml(i18n.translate("module.terms.of.service.consent.here"))}</a></div>
                            </div>
                        </label>`,
                    )
                    .join("")}</div>`,
        variant: "warning",
        mandatory: true,
        onOpen(overlay) {
            const consentCheckboxes = Array.from(
                overlay.querySelectorAll("[data-consent-document]"),
            );
            const submitButton = overlay.querySelector(
                '[data-popup-action="submit"]',
            );
            const updateSubmitState = () => {
                if (submitButton) {
                    submitButton.disabled = !consentCheckboxes.every(
                        (checkbox) => checkbox.checked,
                    );
                }
            };
            consentCheckboxes.forEach((checkbox) => {
                checkbox.addEventListener("change", updateSubmitState);
            });
            updateSubmitState();
            overlay
                .querySelectorAll(
                    '.terms-of-service-consent-read a[target="_blank"]',
                )
                .forEach((link) => {
                    link.addEventListener("click", (event) => {
                        event.stopPropagation();
                    });
                });
            overlay
                .querySelector('[data-popup-action="decline"]')
                ?.setAttribute(
                    "title",
                    i18n.translate(
                        "module.terms.of.service.consent.decline.hint",
                    ),
                );
        },
        onAction(actionId, overlay) {
            if (actionId !== "submit") return true;
            const checked = Array.from(
                overlay.querySelectorAll("[data-consent-document]"),
            ).filter((checkbox) => checkbox.checked);
            if (checked.length !== pendingDocuments.length) {
                const showToast = ctx.capabilities.get("ui:showToast");
                if (typeof showToast !== "function") {
                    throw new Error(
                        "Required UI capability unavailable: ui:showToast",
                    );
                }
                showToast(
                    i18n.translate(
                        "module.terms.of.service.consent.select.all.error",
                    ),
                    { variant: "error" },
                );
                return false;
            }
            return true;
        },
        actions: [
            ...(allowCancel
                ? [
                      {
                          id: "cancel",
                          label: i18n.translate("ui.reuse.cancel"),
                          variant: "neutral",
                      },
                  ]
                : []),
            ...(accountActions
                ? [
                      {
                          id: "delete",
                          label: i18n.translate(
                              "module.terms.of.service.consent.delete.account",
                          ),
                          variant: "cancel",
                      },
                      {
                          id: "decline",
                          label: i18n.translate(
                              "module.terms.of.service.consent.decline",
                          ),
                          variant: "cancel",
                      },
                  ]
                : []),
            {
                id: "submit",
                label: i18n.translate("module.terms.of.service.consent.submit"),
                variant: "confirm",
            },
        ],
    });
}
