import { normalizeTranslationResolver } from "./reuse/translation-resolver.js";
import { createOfflineConsent } from "./offline-consent.js";
import {
    importReuseModule,
    loadReuseStylesheet,
    uiCtx,
} from "./reuse/resources.js";

const [
    { apiFetch },
    { applyDocumentTitle, createI18n },
    { renderMarkdown, initializeMarkdownCodeCopy },
    { escapeHtml },
    { beginPageLoading, mountWhenDirect },
    { ensureFullAccountSession },
    { createUnsavedChangesBar },
    { renderInfoTooltip },
    { createCollapsibleSectionComposer },
    { createPageComposer },
    { createSideMenu },
    { ensurePageStylesheet },
] = await Promise.all([
    importReuseModule("api-client.js"),
    importReuseModule("i18n.js"),
    importReuseModule("markdown-renderer.js"),
    importReuseModule("escape-html.js"),
    importReuseModule("page-entry.js"),
    importReuseModule("auth-session.js"),
    importReuseModule("unsaved-changes.js"),
    importReuseModule("info-tooltip.js"),
    importReuseModule("collapsible-section-composer.js"),
    importReuseModule("page-composer/index.js"),
    importReuseModule("side-menu.js"),
    importReuseModule("page-styles.js"),
]);

await Promise.all([
    ensurePageStylesheet(new URL("./styles/legal.css", import.meta.url).href),
    loadReuseStylesheet("state-pill.css"),
    loadReuseStylesheet("document-diff.css"),
]);

const API_PATH = "/api/v1/modules/terms-of-service";
const DOCUMENTS = [
    { slug: "terms-of-service", titleKey: "terms" },
    { slug: "privacy-policy", titleKey: "privacy" },
    { slug: "eula", titleKey: "eula" },
];
const publicPageComposers = new WeakMap();
const REPORT_PAGE_SIZE = 10;
const CONSENT_REPORT_REFRESH_INTERVAL_MS = 5_000;
const paginationUi = uiCtx.capabilities.get("ui:pagination");

if (
    typeof paginationUi?.createPagination !== "function" ||
    typeof paginationUi?.renderPaginationControls !== "function" ||
    typeof paginationUi?.bindPaginationControls !== "function"
) {
    throw new Error("Required UI capability unavailable: ui:pagination");
}

function showError(message) {
    const openErrorPopup = uiCtx.capabilities.get("ui:openErrorPopup");
    if (typeof openErrorPopup !== "function") {
        throw new Error(
            "Required UI capability unavailable: ui:openErrorPopup",
        );
    }
    openErrorPopup({
        error: new Error(message),
        context: "terms-of-service",
    });
}

function showToast(message) {
    const toast = uiCtx.capabilities.get("ui:showToast");
    if (typeof toast !== "function") {
        throw new Error("Required UI capability unavailable: ui:showToast");
    }
    toast(message, { variant: "success" });
}

async function readPayload(response) {
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error?.code ?? "request_failed");
    return payload.data;
}

function consentReportMarkup(i18n) {
    return `<section class="terms-of-service-report" data-consent-report>
        <div class="terms-of-service-report-toolbar">
            <input type="search" class="form-builder-input" data-consent-search placeholder="${escapeHtml(i18n.translate("module.terms.of.service.report.search"))}">
            <div class="terms-of-service-report-filters">${[
                "all",
                "accepted",
                "outstanding",
            ]
                .map(
                    (filter) =>
                        `<button type="button" class="state-pill${filter === "all" ? " is-active" : ""}" data-consent-filter="${filter}" aria-pressed="${filter === "all"}">${escapeHtml(i18n.translate(`module.terms.of.service.report.${filter}`))}</button>`,
                )
                .join("")}</div>
        </div>
        <div data-consent-report-table></div>
    </section>`;
}

function activateConsentReport(panel, document, i18n, apiFetch) {
    const report = panel.querySelector("[data-consent-report]");
    if (!report) return null;
    let filter = "all";
    let query = "";
    const pagination = paginationUi.createPagination({
        data: [],
        perPage: REPORT_PAGE_SIZE,
    });
    const render = () => {
        const users = (document.consentUsers ?? [])
            .map((user) => ({
                ...user,
                accepted:
                    Boolean(user.version) && user.version === document.version,
            }))
            .filter(
                (user) =>
                    (filter === "all" ||
                        (filter === "accepted"
                            ? user.accepted
                            : !user.accepted)) &&
                    user.label.toLowerCase().includes(query.toLowerCase()),
            );
        const page = pagination.updateData(users);
        const rows = page.items
            .map(
                (user) =>
                    `<tr><td>${escapeHtml(user.label)}</td><td><span class="state-pill ${user.accepted ? "pill-active" : "pill-disabled"}">${escapeHtml(i18n.translate(`module.terms.of.service.report.${user.accepted ? "accepted" : "outstanding"}`))}</span></td><td>${user.version ? `<code>${escapeHtml(user.version)}</code>` : escapeHtml(i18n.translate("module.terms.of.service.report.not.consented"))}</td><td><code>${escapeHtml(document.version)}</code></td></tr>`,
            )
            .join("");
        report.querySelector("[data-consent-report-table]").innerHTML =
            `<div class="terms-of-service-report-table-wrap"><table><thead><tr><th>${escapeHtml(i18n.translate("module.terms.of.service.report.user"))}</th><th>${escapeHtml(i18n.translate("module.terms.of.service.report.status"))}</th><th>${escapeHtml(i18n.translate("module.terms.of.service.report.consented.version"))}</th><th>${escapeHtml(i18n.translate("module.terms.of.service.report.latest.version"))}</th></tr></thead><tbody>${rows || `<tr><td colspan="4">${escapeHtml(i18n.translate("module.terms.of.service.report.empty"))}</td></tr>`}</tbody></table></div>${paginationUi.renderPaginationControls(
                {
                    page,
                    labels: {
                        previous: i18n.translate(
                            "module.terms.of.service.report.previous",
                        ),
                        next: i18n.translate(
                            "module.terms.of.service.report.next",
                        ),
                        status: i18n.translate(
                            "module.terms.of.service.report.page",
                        ),
                    },
                    ariaLabel: i18n.translate(
                        "module.terms.of.service.report.pages",
                    ),
                    escapeHtml,
                },
            )}`;
        paginationUi.bindPaginationControls(report, pagination, {
            onChange: render,
        });
    };
    report.addEventListener("input", (event) => {
        if (!event.target.matches("[data-consent-search]")) return;
        query = event.target.value;
        pagination.setPage(0);
        render();
    });
    report.addEventListener("click", (event) => {
        const filterButton = event.target.closest("[data-consent-filter]");
        if (filterButton) {
            filter = filterButton.dataset.consentFilter;
            pagination.setPage(0);
            report
                .querySelectorAll("[data-consent-filter]")
                .forEach((button) => {
                    const isActive = button === filterButton;
                    button.classList.toggle("is-active", isActive);
                    button.setAttribute("aria-pressed", String(isActive));
                });
        } else return;
        render();
    });
    render();
    return {
        render,
        async refresh() {
            const consentEntries = await apiFetch(
                `${API_PATH}/consent-report/${document.slug}`,
            ).then(readPayload);
            const consentByAccount = new Map(
                consentEntries.map((entry) => [entry.accountId, entry.version]),
            );
            document.consentUsers = (document.consentUsers ?? []).map(
                (user) => ({
                    ...user,
                    version: consentByAccount.get(user.accountId) ?? null,
                }),
            );
            render();
        },
    };
}

function documentDescriptor(document, i18n) {
    const hasPublishedContent = Boolean(
        document.version && String(document.markdown ?? "").trim(),
    );
    const actionKey = hasPublishedContent ? "remove" : "add";
    const actionVariant = hasPublishedContent ? "btn-cancel" : "btn-confirm";
    return {
        id: document.slug,
        title: i18n.translate(
            `module.terms.of.service.document.${document.titleKey}`,
        ),
        className: "terms-of-service-document",
        contentClassName: "terms-of-service-document-content",
        open: hasPublishedContent,
        controlsHtml: `<button class="terms-of-service-document-action ${actionVariant}" data-legal-action="${actionKey}" type="button"
                aria-label="${escapeHtml(i18n.translate(`module.terms.of.service.action.${actionKey}`))}">${escapeHtml(i18n.translate(`module.terms.of.service.action.${actionKey}`))}</button>`,
        contentHtml: `<div class="terms-of-service-editor">
            <div class="terms-of-service-compose-pane">
                <textarea rows="16" aria-label="${escapeHtml(i18n.translate("module.terms.of.service.editor.content"))}">${escapeHtml(document.markdown ?? "")}</textarea>
            </div>
            <div class="terms-of-service-preview-pane" hidden></div>
            <div class="collapsible-section-action-row terms-of-service-mode-row">
                <button class="terms-of-service-mode-toggle btn-neutral is-active" type="button" data-mode="compose" aria-pressed="true">${escapeHtml(i18n.translate("module.terms.of.service.action.compose"))}</button>
                <button class="terms-of-service-mode-toggle btn-neutral" type="button" data-mode="preview" aria-pressed="false">${escapeHtml(i18n.translate("module.terms.of.service.action.preview"))}</button>
            </div>
            ${hasPublishedContent ? consentReportMarkup(i18n) : ""}
        </div>`,
    };
}

function activateEditor(
    panel,
    document,
    {
        apiFetch,
        consentReport,
        dirtyBar,
        i18n,
        onConsentReportCreated,
        openPopup,
    },
) {
    const editor = panel.querySelector(".terms-of-service-editor");
    const textarea = panel.querySelector("textarea");
    const composePane = panel.querySelector(".terms-of-service-compose-pane");
    const previewPane = panel.querySelector(".terms-of-service-preview-pane");
    const documentAction = panel.querySelector(
        ".terms-of-service-document-action",
    );
    const composeButton = panel.querySelector('[data-mode="compose"]');
    const previewButton = panel.querySelector('[data-mode="preview"]');
    let activeConsentReport = consentReport;
    let savedMarkdown = document.markdown ?? "";
    panel.dataset.legalDraft = String(textarea.value !== savedMarkdown);
    panel.dataset.legalEditor = String(panel.open);
    let editorActive = panel.open;

    async function save() {
        if (textarea.value === savedMarkdown) return;
        const response = await apiFetch(
            `${API_PATH}/documents/${document.slug}`,
            {
                method: "PUT",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ markdown: textarea.value }),
            },
        );
        const publishedDocument = await readPayload(response);
        createOfflineConsent({
            policy: uiCtx.capabilities.get("offline:accessPolicy"),
            log: uiCtx.capabilities.get("ui:log"),
        }).observe(publishedDocument);
        Object.assign(document, publishedDocument);
        savedMarkdown = textarea.value;
        panel.dataset.legalDraft = "false";
        editorActive = true;
        syncDocumentAction();
        if (!activeConsentReport) {
            editor.insertAdjacentHTML("beforeend", consentReportMarkup(i18n));
            activeConsentReport = activateConsentReport(
                panel,
                document,
                i18n,
                apiFetch,
            );
            onConsentReportCreated?.(activeConsentReport);
        } else {
            activeConsentReport.render();
        }
    }

    function discard() {
        textarea.value = savedMarkdown;
        panel.dataset.legalDraft = "false";
        if (!savedMarkdown) closeEditor();
    }

    function closeEditor() {
        selectMode("compose");
        panel.open = false;
    }

    function syncDocumentAction() {
        panel.dataset.legalEditor = String(editorActive);
        const actionKey = editorActive ? "remove" : "add";
        documentAction.dataset.legalAction = actionKey;
        documentAction.textContent = i18n.translate(
            `module.terms.of.service.action.${actionKey}`,
        );
        documentAction.setAttribute(
            "aria-label",
            i18n.translate(`module.terms.of.service.action.${actionKey}`),
        );
        documentAction.classList.toggle("btn-cancel", editorActive);
        documentAction.classList.toggle("btn-confirm", !editorActive);
    }

    function selectMode(mode) {
        const previewSelected = mode === "preview";
        composePane.hidden = previewSelected;
        previewPane.hidden = !previewSelected;
        composeButton.setAttribute("aria-pressed", String(!previewSelected));
        previewButton.setAttribute("aria-pressed", String(previewSelected));
        composeButton.classList.toggle("is-active", !previewSelected);
        previewButton.classList.toggle("is-active", previewSelected);
        if (previewSelected) {
            previewPane.innerHTML = renderMarkdown(textarea.value);
            initializeMarkdownCodeCopy();
        } else {
            textarea.focus();
        }
    }

    textarea.addEventListener("input", () => {
        const dirty = textarea.value !== savedMarkdown;
        panel.dataset.legalDraft = String(dirty);
        dirtyBar?.markDirty(document.slug, dirty);
    });
    documentAction.addEventListener("click", async (event) => {
        event.preventDefault();
        if (!editorActive) {
            editorActive = true;
            panel.open = true;
            syncDocumentAction();
            textarea.focus();
            return;
        }
        const result = await openPopup({
            title: i18n.translate("module.terms.of.service.remove.title"),
            body: `<p>${escapeHtml(i18n.translate("module.terms.of.service.remove.prompt"))}</p>`,
            variant: "warning",
            actions: [
                {
                    id: "remove",
                    label: i18n.translate(
                        "module.terms.of.service.action.remove",
                    ),
                    variant: "cancel",
                },
                {
                    id: "keep",
                    label: i18n.translate(
                        "module.terms.of.service.action.keep",
                    ),
                    variant: "confirm",
                },
            ],
        });
        if (result !== "remove") return;
        textarea.value = savedMarkdown;
        panel.dataset.legalDraft = "false";
        dirtyBar?.markDirty(document.slug, false);
        editorActive = false;
        closeEditor();
        syncDocumentAction();
    });
    composeButton.addEventListener("click", (event) => {
        event.preventDefault();
        selectMode("compose");
    });
    previewButton.addEventListener("click", (event) => {
        event.preventDefault();
        selectMode("preview");
    });
    return { discard, save };
}

function mountFloatingDirtyTracker(root, i18n, controllers) {
    const section = root.querySelector("#terms-of-service-legal");
    if (!section?.isConnected) return null;
    const slot = root.querySelector('[data-floating-slot="admin-changes-bar"]');
    if (!slot?.isConnected) return null;
    const dirtyBar = createUnsavedChangesBar(slot, {
        confirmMessage: i18n.translate(
            "module.terms.of.service.editor.unsaved",
        ),
        onSave: async () => {
            try {
                await Promise.all(
                    controllers.map((controller) => controller.save()),
                );
                showToast(
                    i18n.translate("module.terms.of.service.message.updated"),
                );
            } catch (error) {
                showError(i18n.translate("module.terms.of.service.error.save"));
                throw error;
            }
        },
        onDiscard: () => {
            controllers.forEach((controller) => controller.discard());
        },
    });
    return dirtyBar;
}

function documentsMarkup(documents, i18n) {
    const sectionComposer = createCollapsibleSectionComposer({
        escapeHtml,
        detailsLabel: i18n.translate("module.terms.of.service.action.details"),
    });
    return `<div class="terms-of-service-heading">
        <h2>${escapeHtml(i18n.translate("module.terms.of.service.admin.title"))}
            ${renderInfoTooltip(
                i18n.translate("module.terms.of.service.editor.markdown.hint"),
                i18n.translate(
                    "module.terms.of.service.editor.more.information",
                ),
                "terms-of-service-markdown",
            )}
        </h2>
    </div>
    <div class="terms-of-service-documents">
        ${sectionComposer.render(documents.map((document) => documentDescriptor(document, i18n)))}
    </div>`;
}

export function createAdminSection({ i18n: hostI18n, apiFetch, openPopup }) {
    const i18n = normalizeTranslationResolver(hostI18n);
    let documents = DOCUMENTS;
    let dirtyBar;
    let stopConsentReportUpdates;
    const dataReady = apiFetch(`${API_PATH}/documents`)
        .then(readPayload)
        .then(async (storedDocuments) => {
            documents = DOCUMENTS.map((definition) => ({
                ...definition,
                ...storedDocuments.find(
                    (document) => document.slug === definition.slug,
                ),
                consentUsers: [],
            }));
            try {
                const [users, ...reports] = await Promise.all([
                    apiFetch("/api/v1/users").then(readPayload),
                    ...DOCUMENTS.map((document) =>
                        apiFetch(
                            `${API_PATH}/consent-report/${document.slug}`,
                        ).then(readPayload),
                    ),
                ]);
                documents.forEach((document, documentIndex) => {
                    document.consentUsers = users.map((user) => {
                        const accountId = String(
                            user.accountId ??
                                user.id ??
                                user.username ??
                                user.handle,
                        );
                        const consent = reports[documentIndex].find(
                            (entry) => entry.accountId === accountId,
                        );
                        return {
                            accountId,
                            label: String(
                                user.displayName ??
                                    user.username ??
                                    user.handle ??
                                    accountId,
                            ),
                            version: consent?.version ?? null,
                        };
                    });
                });
            } catch (error) {
                uiCtx.capabilities.get("ui:log")?.(
                    "error",
                    "Legal consent reporting data loading failed.",
                    {
                        component: "terms-of-service",
                        operation: "loadConsentReportingData",
                        error:
                            error instanceof Error
                                ? error.message
                                : String(error),
                    },
                );
            }
        })
        .catch((error) => {
            uiCtx.capabilities.get("ui:log")?.(
                "error",
                "Legal administration data loading failed.",
                {
                    component: "terms-of-service",
                    operation: "loadAdministrationData",
                    error:
                        error instanceof Error ? error.message : String(error),
                },
            );
            showError(i18n.translate("module.terms.of.service.error.load"));
        });

    return {
        id: "terms-of-service-legal",
        label: i18n.translate("module.terms.of.service.admin.title"),
        dataReady,
        subComposerOptions: {
            allowCustomization: false,
            preferenceKey: "terms-of-service-legal",
            heading: "",
            onRender(root) {
                const controllers = [];
                const consentReports = [];
                dirtyBar?.destroy?.();
                stopConsentReportUpdates?.();
                dirtyBar = mountFloatingDirtyTracker(root, i18n, controllers);
                for (const definition of documents) {
                    const panel = root.querySelector(
                        `[data-collapsible-section="${definition.slug}"]`,
                    );
                    if (panel) {
                        const consentReport = activateConsentReport(
                            panel,
                            definition,
                            i18n,
                            apiFetch,
                        );
                        if (consentReport) consentReports.push(consentReport);
                        controllers.push(
                            activateEditor(panel, definition, {
                                apiFetch,
                                consentReport,
                                dirtyBar,
                                i18n,
                                onConsentReportCreated: (report) => {
                                    if (report) consentReports.push(report);
                                },
                                openPopup,
                            }),
                        );
                    }
                }
                const refreshConsentReports = () => {
                    void Promise.all(
                        consentReports.map((report) => report.refresh()),
                    ).catch((error) => {
                        uiCtx.capabilities.get("ui:log")?.(
                            "error",
                            "Consent report refresh failed.",
                            {
                                component: "terms-of-service",
                                operation: "refreshConsentReports",
                                error:
                                    error instanceof Error
                                        ? error.message
                                        : String(error),
                            },
                        );
                    });
                };
                const refreshTimer = setInterval(() => {
                    if (document.visibilityState === "visible") {
                        refreshConsentReports();
                    }
                }, CONSENT_REPORT_REFRESH_INTERVAL_MS);
                window.addEventListener(
                    "terms-of-service:consent-recorded",
                    refreshConsentReports,
                );
                stopConsentReportUpdates = () => {
                    clearInterval(refreshTimer);
                    window.removeEventListener(
                        "terms-of-service:consent-recorded",
                        refreshConsentReports,
                    );
                };
            },
            onUnmount() {
                dirtyBar?.destroy?.();
                dirtyBar = undefined;
                stopConsentReportUpdates?.();
                stopConsentReportUpdates = undefined;
            },
            elements: [
                {
                    id: "terms-of-service-documents",
                    label: i18n.translate(
                        "module.terms.of.service.admin.title",
                    ),
                    pinned: true,
                    gridSize: { default: [12, 6], min: [6, 4], max: "full" },
                    render: () => documentsMarkup(documents, i18n),
                },
            ],
        },
    };
}

export async function mount(root, { signal } = {}) {
    if (signal?.aborted) return;
    const finishLoading = beginPageLoading(root);
    signal?.addEventListener("abort", finishLoading, { once: true });
    try {
        const i18n = normalizeTranslationResolver(
            await createI18n({
                componentStringBaseUrls: [
                    "/static/modules/terms-of-service/languages",
                ],
            }),
        );
        if (signal?.aborted) return;
        const slug = location.pathname.slice(1);
        const definition = DOCUMENTS.find((document) => document.slug === slug);
        if (!definition) throw new Error("Unsupported legal document route.");
        const title = i18n.translate(
            `module.terms.of.service.document.${definition.titleKey}`,
        );
        const authenticated = Boolean(
            localStorage.getItem("cognis_access_token"),
        );
        const comparisonMode =
            authenticated &&
            new URLSearchParams(window.location.search).get("view") ===
                "changes";
        if (authenticated) await ensureFullAccountSession();
        if (signal?.aborted) return;
        let renderedContent = "";
        try {
            if (comparisonMode) {
                const documentDifference =
                    uiCtx.capabilities.get("ui:documentDiff");
                if (
                    typeof documentDifference?.renderMarkdownDocumentDifference !==
                    "function"
                ) {
                    throw new Error(
                        "Required UI capability unavailable: ui:documentDiff",
                    );
                }
                const response = await apiFetch(
                    `${API_PATH}/consent-diff/${slug}`,
                    { signal },
                );
                renderedContent =
                    documentDifference.renderMarkdownDocumentDifference(
                        await readPayload(response),
                    );
            } else {
                const response = await apiFetch(`${API_PATH}/public/${slug}`, {
                    signal,
                });
                const document = await readPayload(response);
                createOfflineConsent({
                    policy: uiCtx.capabilities.get("offline:accessPolicy"),
                    log: uiCtx.capabilities.get("ui:log"),
                }).observe(document);
                renderedContent = renderMarkdown(document.markdown);
            }
        } catch (error) {
            if (signal?.aborted) return;
            uiCtx.capabilities.get("ui:log")?.(
                "error",
                comparisonMode
                    ? "Legal document comparison rendering failed."
                    : "Public legal document rendering failed.",
                {
                    component: "terms-of-service",
                    operation: comparisonMode
                        ? "renderConsentDiff"
                        : "renderPublicDocument",
                    slug,
                    error:
                        error instanceof Error ? error.message : String(error),
                },
            );
            renderedContent = `<p>${escapeHtml(
                i18n.translate(
                    comparisonMode
                        ? "module.terms.of.service.consent.changes.unavailable"
                        : "module.terms.of.service.public.unavailable",
                ),
            )}</p>`;
        }

        if (signal?.aborted) return;
        applyDocumentTitle(
            i18n,
            `module.terms.of.service.public.page.title.${definition.titleKey}`,
        );
        let navigationMenu = createSideMenu({
            groups: [],
            storageKeyPrefix: "terms-of-service-sections",
        });
        const selectDocumentSection = (sectionId) => {
            navigationMenu.setActive(sectionId);
        };
        const composer = createPageComposer(root, {
            signal,
            allowCustomization: false,
            elements: [
                {
                    id: `${slug}-document`,
                    label: title,
                    pinned: true,
                    gridSize: { default: [12, 1], min: [6, 1], max: "full" },
                    render: () =>
                        `<article class="terms-of-service-rendered content-panel">${renderedContent}</article>`,
                },
            ],
            preferenceKey: `terms-of-service-public-${slug}`,
            i18n,
            pageContext: { title, subtitle: "" },
            toolbar: [
                {
                    id: "document-sections",
                    label: i18n.translate(
                        "module.terms.of.service.public.navigation",
                    ),
                    render: () =>
                        `<div data-legal-document-navigation>${navigationMenu.render()}</div>`,
                },
            ],
            toolbarScrollable: true,
            contentScrolling: false,
            showTopbar: authenticated,
            showNavbar: authenticated,
            showThemeToggle: authenticated,
            showFooter: authenticated,
            frameless: false,
            persistLayoutPreferences: authenticated,
            requireAccountSession: authenticated,
            enableAccountEnhancements: authenticated,
            onRender() {
                if (signal?.aborted) return;
                const article = root.querySelector(
                    ".terms-of-service-rendered",
                );
                const navigationItems = [];
                article
                    ?.querySelectorAll("h2, h3")
                    .forEach((heading, index) => {
                        const id = `${slug}-section-${index + 1}`;
                        heading.id = id;
                        navigationItems.push({
                            id,
                            label: heading.textContent,
                            targetId: id,
                        });
                    });
                const navigation = root.querySelector(
                    "[data-legal-document-navigation]",
                );
                navigationMenu = createSideMenu({
                    groups: [
                        {
                            id: slug,
                            label: title,
                            items: navigationItems,
                        },
                    ],
                    storageKeyPrefix: "terms-of-service-sections",
                    activeId: navigationItems[0]?.id,
                    onSelect: selectDocumentSection,
                    scrollBehavior: "smooth",
                });
                if (navigation) {
                    navigation.innerHTML = navigationMenu.render();
                    navigationMenu.mount(navigation, { signal });
                }
                initializeMarkdownCodeCopy();
            },
        });
        if (signal?.aborted) return;
        publicPageComposers.get(root)?.destroy?.();
        publicPageComposers.set(root, composer);
        signal?.addEventListener(
            "abort",
            () => {
                if (publicPageComposers.get(root) !== composer) return;
                publicPageComposers.delete(root);
                composer.destroy();
            },
            { once: true },
        );
        await composer.init();
        if (signal?.aborted) return;
        const refreshFooterLinks = uiCtx.capabilities.get(
            "terms-of-service:refreshFooterLinks",
        );
        if (typeof refreshFooterLinks === "function") {
            await refreshFooterLinks({ forceRender: true });
        }
    } finally {
        finishLoading();
    }
}

export function unmount(root) {
    publicPageComposers.get(root)?.destroy?.();
    publicPageComposers.delete(root);
    root.replaceChildren();
}

const directRouteSlug = location.pathname.slice(1);
if (DOCUMENTS.some((document) => document.slug === directRouteSlug)) {
    await mountWhenDirect(mount).catch((error) => {
        showError(error instanceof Error ? error.message : String(error));
    });
}
