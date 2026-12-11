# Usage

Read published legal documents and give explicit consent to their current versions.

## Prerequisites

Public legal text can be read without signing in. Consent belongs to the signed-in account; publication and account-wide reports require administrator access.

## Examples

**Read and accept published documents**

1. Open Terms of Service, Privacy Policy or EULA from a published footer link. Each link shows the current published text; missing links can mean that document has not been published.
2. When Cognis asks for renewed consent, open each required document. Returning users can inspect the comparison with their previously accepted version when that version is available.
3. Select every required checkbox and submit acceptance while online. Declining signs out; closing a guide or reading a document does not record acceptance.

**Review legal documents during sign-up**

1. Fill in the registration form and choose Create Account. If legal documents are published, Cognis opens the consent dialog before creating the account.
2. Open each document link, read the current version, and select its checkbox if you agree. The continue action becomes available once every box is selected.
3. Choose Submit to resume registration, or Cancel to return to the form without creating an account.

**Draft, preview and publish as an administrator**

1. Open the Legal section in Administration. Choose Add for an unpublished document, or edit its existing Markdown.
2. Use Compose and Preview to review the text. Preview does not publish it.
3. Choose Save from the pending-changes menu when ready to publish. This creates a document version and recalculates consent status. Discard restores published text or closes an unsaved new editor.
4. Open a published document's compliance tracker. Search accounts, choose All, Accepted or Outstanding, and compare Consented Version with Latest Version. Unpublished documents have no acceptance report to complete.

Administrator document inspection and the current account's consent status are available through:

```sh
cognisctl modules:terms-of-service:documents
cognisctl modules:terms-of-service:consent
```

These commands read status; neither publishes a draft nor accepts documents.

## Expected Results

Consent records the account’s acceptance of an exact published version. A new required version needs new acceptance; a tutorial or preview never accepts or publishes on the user’s behalf.

## Troubleshooting

Required acceptance needs an online server check. If offline access is denied, reconnect and review current requirements; cached text alone is not proof of acceptance.
