# Consent on Shared Pages

**Feature Branch:** fix-consent-share-session

## Keep Account Consent Scoped

Terms of Service asks guests to accept the current published documents through the Share loading flow. The module owns the prompt and validates the response before access.

## Confirm Legal Consent

After the server accepts consent, the module shows a confirmation toast for both account and guest consent.

## Keep consent in the share flow

Guests and signed-in users use the same required consent dialog and document checkboxes. Guests can open the share after submitting consent.

## Review each document during registration

Create Account opens the shared consent dialog before the account is created. The dialog links to every published document and records only the versions reviewed and accepted.

## Remove the consent popup tutorial

The consent popup presents the published documents and consent controls directly.

## Explain registration consent

The usage guide explains how to read the published documents, submit acceptance, or return to the registration form.

## Commits

- [3de6935](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/3de6935c29dc3aac524c62f287932d60a0f9708d)
- [2111d07](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/2111d07b86bc21294edd45b97f189bf2d3c60f27)
- [7f226d4](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/7f226d4e695044b31693416a9f004c0acd914086)
- [e52063a](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/e52063a2cf5672da09294307b7e056b79fa74169)
- [8de367c](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/8de367c34f02b23396879ee80dbf8dfa5ec467a0)
- [9f7582f](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/9f7582f0d0eb9327ba00dc374e66fd5838b1013d)
- [38435c8](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/38435c80605656b64f6e593797b29bdb42e4055a)
- [111dcb3](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/111dcb330fbd93046665b4a5fd9a3c006093a26f)
- [af0011b](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/af0011b35f2f488978e1e4a03abaceb9f282d533)
