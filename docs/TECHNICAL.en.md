# Technical Reference

The legal-documents module publishes versioned Markdown and records each account’s explicit acceptance of the current published document set. It integrates registration, signed-in consent enforcement, public legal pages and administrator compliance reports.

## Interfaces

Public Composer pages are `/terms-of-service`, `/privacy-policy` and `/eula`. Their fixed slugs are `terms-of-service`, `privacy-policy` and `eula`. HTTP routes are rooted at `/api/v1/modules/terms-of-service`:

| Method and suffix           | Access and result                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------- |
| `GET /public`               | Anonymous publication index; published records only.                                      |
| `GET /public/:slug`         | Anonymous current Markdown; `404 not_published` when absent.                              |
| `GET /documents`            | Administrator latest-document index.                                                      |
| `PUT /documents/:slug`      | Administrator publication with `{markdown}`; nonempty text, body at most 1,000,000 bytes. |
| `GET /consent`              | Signed-in account’s current acceptance status.                                            |
| `POST /consent`             | Signed-in acceptance of `{accepted: true, versions: {slug: hash}}`.                       |
| `GET /consent-report/:slug` | Administrator account compliance report.                                                  |
| `GET /consent-diff/:slug`   | Signed-in comparison of that account’s accepted version with the latest.                  |

Consent requires every currently published version. Malformed/incomplete sets return `400`; stale versions conflict rather than authorizing old acceptance. An unavailable historical version produces an explicit comparison result, not an empty difference.

The consent comparison endpoint runs the published `terms-of-service:consentDiff` flow in `validate`, `execute`, `present` order. The owned hook IDs are `terms-of-service:consentDiff.validate`, `terms-of-service:consentDiff.execute`, and `terms-of-service:consentDiff.present`.

### Installed command syntax

```text
cognisctl modules:terms-of-service:documents
cognisctl modules:terms-of-service:consent
```

## Configuration

There is no module-preferences form. Administrators author the three fixed documents in the Legal section. Save publishes a new immutable version through `docs:versionStore`; Preview only renders a draft. `db:executor` stores consent in `terms_of_service_consents`. Published versions and consent survive disable/restart and are deleted on uninstall only with `deleteContent`.

The module requires `auth:onboarding` for registration and host contracts for document differences, account access, footer links and offline policy. The manifest defines the complete capability requirements; absent required contracts reject bootstrap.

## Behavior

### Publication and reading

Composer owns layout and heading navigation. Anonymous readers receive the document frame without account-dependent controls; authenticated readers receive the normal shell. Footer contributions include only published documents. `?view=changes` requests the signed-in account’s accepted-versus-latest comparison through `ui:documentDiff`.

Editors track staged Markdown separately from published content. Save publishes, Discard restores, and closing/removing an editor requires normal discard protection; removing the editor does not delete immutable published versions. Reports offer account search, All/Accepted/Outstanding filters, ten-row pagination and accepted/latest hashes. Publishing recalculates reports; visible reports refresh every five seconds.

### Consent and registration

Signed-in enforcement uses the verified account session from `session:isAuthenticated` and checks each published document independently at authentication and during five-second foreground refreshes. The singleton consent dialog lists outstanding documents, disables submission until all required checkboxes are selected, and records the complete published version set. Decline uses host logout. Public legal pages do not open this dialog. The module extends the `checkRequirements` stage of `share:loadContent` for guests whenever legal documents are published. The current document versions and share identity determine the revision. The module owns the localized prompt through `share:respondToContentRequirement` and validates the submitted revision on the server before the flow can load content. The guest consent dialog offers a walkthrough for reviewing documents, accepting to open the shared item. Its targets and help actions belong to the open dialog.

Create Account opens the shared consent dialog before the account is created. The dialog links to every published document and records only the versions reviewed and accepted. Registration contributes only `terms-of-service:consent:status` and `terms-of-service:consent:record` through the version-one `auth:onboarding` contract. Auth supplies the verified account and validates credential scope/lifetime. The module checks current authority around asynchronous work; its preparation flow validates input but cannot itself record acceptance. Publication and consent are not a cross-store transaction: a concurrent publication can immediately require another acceptance. A lost response does not establish whether a write committed.

### Offline access and lifecycle

Server-confirmed consent snapshots are account-scoped. A known unaccepted version blocks offline content and queued replay; consent cannot be granted offline. Cache failures revoke offline permission without preventing online consent checks. Recovery reauthenticates and refreshes policy before replay. Temporary ordinary endpoint unavailability is logged and retried; missing-translation failures propagate rather than bypassing enforcement.

Disable removes scoped hooks, footer contributions and polling. Account deprovisioning removes that account’s consent. User and administrator guides cover published reading, staged editing/preview and existing compliance data; no guide accepts or publishes on the user’s behalf.

After the server accepts consent, the module shows a confirmation toast for both account and guest consent. The guest walkthrough is optional and a failure to start it leaves the consent actions available.

Guests and signed-in users use the same required consent dialog and document checkboxes. Guests can open the share after submitting consent.

## Security

Publication and account-wide reports require administrator authorization; public Markdown is readable anonymously. Session consent derives identity from claims, onboarding from the Auth operation context, never client account IDs. Acceptance must be explicit and cover exact current versions. Credential revocation and a database write are separate operations; a late cancellation cannot roll back an already committed write. Logs exclude document contents and credentials. Browser diagnostics and localized failures use host capabilities.

## Reference

- [manifest.json](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/manifest.json)
- [bootstrap.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/bootstrap.js)
- [Cognis](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/modules/external/TECHNICAL.en.md)

- [api/routes/documents/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/routes/documents/index.js)
- [api/consent/onboarding.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/consent/onboarding.js)
- [api/store.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/store.js)
- [cli/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/cli/index.js)

- [Host module and documentation standards](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/standard/TECHNICAL.en.md)
