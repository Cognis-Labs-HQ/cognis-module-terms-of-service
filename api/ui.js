import path from "node:path";

const PUBLIC_ROUTES = ["terms-of-service", "privacy-policy", "eula"];

export function registerUi(ctx) {
    ctx.registerCapabilityProvider({
        scriptUrl:
            "/static/modules/terms-of-service/tutorials/admin-provider.js",
        providesCapabilities: ["terms-of-service:adminTutorials"],
        access: { minRole: "admin" },
    });
    ctx.registerCapabilityProvider({
        scriptUrl: "/static/modules/terms-of-service/tutorials/provider.js",
        providesCapabilities: ["terms-of-service:tutorials"],
    });
    ctx.registerStaticDirectory("", path.join(ctx.moduleRoot, "ui"));
    ctx.registerAdminSection({
        id: "terms-of-service-legal",
        label: "module.terms.of.service.admin.title",
        scriptUrl: "/static/modules/terms-of-service/app.js",
        stylesheets: ["/static/modules/terms-of-service/styles/legal.css"],
        stringsBaseUrl: "/static/modules/terms-of-service/languages",
        access: { minRole: "admin" },
    });
    ctx.registerCapabilityProvider({
        scriptUrl: "/static/modules/terms-of-service/consent-enforcement.js",
        providesCapabilities: ["terms-of-service:refreshFooterLinks"],
        offlineAccessGuard: "terms-of-service",
    });
    ctx.registerCapabilityProvider({
        scriptUrl: "/static/modules/terms-of-service/share-consent.js",
        providesCapabilities: [],
        public: true,
    });
    ctx.registerNavbarPlugin({
        scriptUrl: "/static/modules/terms-of-service/consent-enforcement.js",
        stylesheets: ["/static/modules/terms-of-service/styles/legal.css"],
        access: { minRole: "user" },
    });
    ctx.registerAuthFooterPlugin({
        scriptUrl: "/static/modules/terms-of-service/auth-footer.js",
    });
    for (const slug of PUBLIC_ROUTES) {
        ctx.registerSpaRoute({
            id: `terms-of-service-${slug}`,
            pattern: `^/${slug}$`,
            base: `/${slug}`,
            scriptUrl: "/static/modules/terms-of-service/app.js",
            stylesheets: ["/static/modules/terms-of-service/styles/legal.css"],
            public: true,
        });
    }
}
