# Documentation and Host Contracts

**Feature Branch:** feature-documentation-core-alignment

## Shared Contributor Structure

Contributor guidance follows the merged X SSO baseline, with module-specific requirements kept in its own section. Authoring scaffolds and documentation validation use the same role-specific structure. XML formatting uses four-space indentation without changing translation values. Route metadata validation requires explicit path and access descriptors; existing module-specific safety checks remain in place.

## Role-Specific Authoring Templates

Contributor scaffolds identify README, USAGE and TECHNICAL in their titles and visible authoring prompts. Each section explains its own audience and required content. Validation rejects unfilled authoring markers in published documentation, including comments and code examples; tests also reject repeated or incorrectly typed template guidance.

## Component-Specific Documentation

The Info, Usage and Technical views describe this module’s actual tasks, setup, public interfaces and operational limits in all four supported languages. Usage includes concrete procedures and expected results; Technical identifies administrator fields, installed command syntax and owned source files. Marketplace links resolve into the same bundle. Validation rejects stock filler and checks documented fields and commands against the manifest and real CLI registration.

## Structured documentation

Info, Usage and Technical are complete localized document families declared by the module manifest. User introductions, practical procedures and current API/configuration contracts have separate views. Strict layout, reference and filename checks run in the standalone suite and CI. Source-file links follow the default branch; changelog labels retain concise commit references.

## Gateway diagnostics

Runtime diagnostics follow the host logging gateway and its output policy. Command reports use terminal streams, and a native-console guard checks module JavaScript, including aliases and computed access. Existing provider ownership, authorization and tutorial completion identities are preserved.

## Descriptive bindings

Syntax-tree naming validation scans JavaScript and TypeScript source, tooling, tests and fixtures without baselines or per-file exemptions. It checks runtime bindings, signature labels, private members, owned composite type names and methods. Conventional short forms remain valid as direct names such as `db`, `this.db`, `args` and LDAP `dn`. Composites expand non-unit abbreviations, including names inherited from upstream: `DatabaseExecutor`, `KeyringDatabaseExecutor`, `createDatabaseExecutor`, `baseDistinguishedName` and `registerStaticDirectory`. Opaque shorthand, numbered placeholders and consumed ignored bindings fail validation. Unused, unexported `_`, `id` and arithmetic `i`/`j`/`k` counters retain their defined roles; generic type parameters, canonical dependency/platform names and public payload keys retain their contracts. Owned API declarations, imports, exports and callers use one consistent name; naming-only aliases, including type aliases, fail validation. Regression fixtures protect the direct/composite distinction and canonical platform APIs. Localized technical manuals, contributor guidance, module versions, lockfiles and packaged hashes are synchronized. Measurement-unit tokens such as `ms`, `sec`, `px`, `rad` and `deg` stay abbreviated inside composites; timing and pixel expansions are restored to forms such as `INVITE_EXPIRY_MS`, `timeoutMs` and `widthPx`. Regression fixtures enforce the unit exception without admitting opaque neighboring words.

## Commits

- [c9a4fd5](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/c9a4fd5465026bd64703dc4203e50be347204f72)
- [bb97b11](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/bb97b11a9e404d6e6ae371276e26300984c068b7)
- [1afd987](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/1afd987ea2619d325592284ad3c767de8de11fec)
- [fb8b2c4](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/fb8b2c4f834613cff0b840c880e0e9051cf1e005)
- [3195902](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/31959026c4ee832b9aff777c853ca41babbc0a81)
- [335b990](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/335b990711b7c4fa16ea884143ffaa483e9982e2)
- [db7cf98](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/db7cf981d2b9138cbf611bdda6d4a44cde666cb9)
- [6e3ffac](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/6e3ffacc70d8d8343a32e601c38625f0a8b25e7b)
- [5f753fa](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/5f753fa0e17b767646fb6e41bf280ccd87c345f6)
