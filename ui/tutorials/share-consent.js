const prefix = "module.terms.of.service.tutorial.share";
const popupMarker = "data-terms-share-consent-popup";

const controls = {
    documents: "[data-guest-consent-documents]",
    accept: '[data-popup-action="accept"]',
    cancel: '[data-popup-action="cancel"]',
};

export async function prepareShareConsentGuide(ctx, signal, i18n) {
    const api = ctx.capabilities.get("ui:tutorials");
    if (api?.version !== 1) return null;
    const owner = api.owner("module.terms-of-service.share", {
        signal,
        i18n,
    });
    let overlay;
    const visible = () =>
        overlay?.isConnected === true &&
        overlay.classList.contains("popup-overlay--visible");
    try {
        const steps = [];
        for (const [id, selector] of Object.entries(controls)) {
            const target = await owner.target(id, {
                root: () => overlay,
                resolve: () =>
                    visible() ? overlay.querySelector(selector) : null,
            });
            steps.push({
                id,
                target: target.id,
                layer: "overlay",
                popup: `[${popupMarker}]`,
                highlightNext: true,
                effects: { callout: true, arrow: true, spotlight: true },
                titleKey: `${prefix}.${id}.title`,
                bodyKey: `${prefix}.${id}.body`,
            });
        }
        const play = await owner.register({
            id: "guest-consent",
            version: 1,
            titleKey: `${prefix}.title`,
            page: visible,
            available: visible,
            automatic: false,
            steps,
        });
        return {
            bind: (element) => {
                overlay = element;
                overlay.setAttribute(popupMarker, "");
            },
            start: () => play.start(),
            dispose: owner.dispose,
        };
    } catch (error) {
        owner.dispose();
        throw error;
    }
}
