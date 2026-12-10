# Technische Referenz

Das Rechtsmodul veröffentlicht versioniertes Markdown und erfasst die ausdrückliche Zustimmung jedes Kontos zum aktuellen veröffentlichten Dokumentensatz. Es verbindet Registrierung, Zustimmungsprüfung, öffentliche Rechtsseiten und Administratorberichte.

## Schnittstellen

Öffentliche Composer-Seiten sind `/terms-of-service`, `/privacy-policy` und `/eula`; die festen Slugs lauten `terms-of-service`, `privacy-policy` und `eula`. HTTP-Routen beginnen mit `/api/v1/modules/terms-of-service`:

| Methode und Suffix          | Zugriff und Ergebnis                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------ |
| `GET /public`               | Öffentlicher Index veröffentlichter Dokumente.                                       |
| `GET /public/:slug`         | Öffentliches aktuelles Markdown; andernfalls `404 not_published`.                    |
| `GET /documents`            | Aktueller Dokumentindex für Administratoren.                                         |
| `PUT /documents/:slug`      | Administratorveröffentlichung mit `{markdown}`; nicht leer, maximal 1 000 000 Bytes. |
| `GET /consent`              | Aktueller Zustimmungsstand des angemeldeten Kontos.                                  |
| `POST /consent`             | Zustimmung mit `{accepted: true, versions: {slug: hash}}`.                           |
| `GET /consent-report/:slug` | Kontobericht für Administratoren.                                                    |
| `GET /consent-diff/:slug`   | Vergleich der vom Konto akzeptierten mit der neuesten Fassung.                       |

Zustimmung erfordert alle aktuell veröffentlichten Versionen. Fehlerhafte oder unvollständige Mengen liefern `400`; veraltete Versionen erzeugen einen Konflikt. Fehlende historische Fassungen liefern ein ausdrückliches Vergleichsergebnis statt einer leeren Differenz.

Der Endpunkt für den Zustimmungsvergleich führt den veröffentlichten Ablauf `terms-of-service:consentDiff` mit den Phasen `validate`, `execute` und `present` in dieser Reihenfolge aus. Die Hook-IDs des Moduls lauten `terms-of-service:consentDiff.validate`, `terms-of-service:consentDiff.execute` und `terms-of-service:consentDiff.present`.

### Syntax installierter Befehle

```text
cognisctl modules:terms-of-service:documents
cognisctl modules:terms-of-service:consent
```

## Konfiguration

Es gibt kein Modulpräferenzformular. Administratoren verfassen die drei festen Dokumente im Rechtsbereich. Speichern veröffentlicht eine unveränderliche Version über `docs:versionStore`; Vorschau rendert nur den Entwurf. `db:executor` speichert Zustimmung in `terms_of_service_consents`. Dokumente und Zustimmung überstehen Deaktivierung/Neustart; Deinstallation löscht nur mit `deleteContent`.

Für Registrierung ist `auth:onboarding` erforderlich, außerdem Host-Verträge für Dokumentvergleich, Kontozugriff, Fußzeilen und Offline-Richtlinie. Das Manifest nennt alle Anforderungen; fehlende notwendige Verträge verhindern Bootstrap.

## Verhalten

### Veröffentlichung und Lesen

Composer verwaltet Layout und Überschriftennavigation. Anonyme Leser erhalten den Dokumentrahmen ohne kontogebundene Funktionen, angemeldete die normale Oberfläche. Fußzeilen enthalten nur veröffentlichte Dokumente. `?view=changes` fordert über `ui:documentDiff` den Vergleich der akzeptierten mit der neuesten Fassung an.

Editoren trennen gestuftes Markdown vom veröffentlichten Text. Speichern veröffentlicht, Verwerfen stellt wieder her; Schließen/Entfernen beachtet den üblichen Änderungsschutz und löscht keine unveränderlichen Versionen. Berichte bieten Kontosuche, Alle/Akzeptiert/Ausstehend, zehnzeilige Seiten und akzeptierte/aktuelle Hashes. Veröffentlichung berechnet Berichte neu; sichtbare Berichte aktualisieren sich alle fünf Sekunden.

### Zustimmung und Registrierung

Für die über `session:isAuthenticated` verifizierte Kontositzung wird bei der Authentifizierung und alle fünf Sekunden im Vordergrund jedes veröffentlichte Dokument unabhängig geprüft. Ein einzelner Pflichtdialog zeigt ausstehende Dokumente, erlaubt Absenden erst nach allen Kontrollkästchen und erfasst den vollständigen Versionssatz. Ablehnen verwendet Host-Logout. Öffentliche Rechtsseiten öffnen den Dialog nicht. Sind Rechtsdokumente veröffentlicht, prüft das Modul die Einwilligung von Gästen in `checkRequirements` des Ablaufs `share:loadContent`. Die Dokumentversionen und die Freigabe bestimmen die Revision. Das Modul steuert den lokalisierten Dialog über `share:respondToContentRequirement` und prüft die übermittelte Revision vor dem Zugriff serverseitig. Die Einwilligung für Gäste bietet eine Anleitung zum Lesen der Dokumente, zum Akzeptieren und Öffnen des freigegebenen Elements. Ziele und Hilfeaktionen gehören zum geöffneten Dialog.

„Konto erstellen“ öffnet vor der Kontoerstellung den gemeinsamen Einwilligungsdialog. Er verlinkt jedes veröffentlichte Dokument und speichert nur die geprüften und akzeptierten Versionen. Die Registrierung trägt nur `terms-of-service:consent:status` und `terms-of-service:consent:record` über `auth:onboarding` Version eins bei. Auth liefert die verifizierte Identität und prüft Berechtigungsumfang/Lebensdauer. Das Modul prüft Autorität um asynchrone Arbeit; der Vorbereitungsablauf validiert nur und schreibt keine Zustimmung. Veröffentlichung und Zustimmung sind keine speicherübergreifende Transaktion: Eine gleichzeitige Veröffentlichung kann sofort neue Zustimmung verlangen. Eine verlorene Antwort beweist keinen Schreibabschluss.

### Offline-Zugriff und Lebenszyklus

Serverbestätigte Zustimmungsschnappschüsse sind kontogebunden. Eine bekannte unakzeptierte Version blockiert Offline-Inhalte und Warteschlangenwiedergabe; offline ist keine Zustimmung möglich. Cachefehler entziehen Offline-Berechtigung, ohne Online-Prüfungen zu verhindern. Wiederherstellung authentifiziert und aktualisiert Richtlinien vor Wiedergabe. Gewöhnliche vorübergehende Endpunktfehler werden protokolliert und erneut geprüft; Übersetzungsfehler umgehen die Durchsetzung nicht.

Deaktivierung entfernt Hooks, Fußzeilen und Abfragen. Kontolöschung entfernt dessen Zustimmung. Nutzer- und Administratorführer behandeln Lesen, gestuftes Bearbeiten/Vorschau und bestehende Berichte, ohne stellvertretend zu akzeptieren oder zu veröffentlichen.

Nach Bestätigung durch den Server zeigt das Modul Gästen und angemeldeten Benutzern eine Bestätigung an. Die Gastführung ist optional. Auch bei einem Fehler bleiben die Einwilligungsaktionen verfügbar.

Gäste und angemeldete Personen verwenden denselben Pflichtdialog mit Kontrollkästchen für die Dokumente. Gäste können die Freigabe nach dem Absenden öffnen.

## Sicherheit

Veröffentlichung und kontoweite Berichte erfordern Administratorrechte; öffentliches Markdown ist anonym lesbar. Sitzungszustimmung nutzt Claims, Onboarding den Auth-Operationskontext und niemals clientseitige Konto-IDs. Zustimmung muss ausdrücklich und für genaue aktuelle Versionen erfolgen. Widerruf von Zugangsdaten und Datenbankschreiben sind getrennt; spätes Abbrechen kann bestätigte Schreibvorgänge nicht zurückrollen. Protokolle enthalten weder Texte noch Zugangsdaten. Browserdiagnosen und übersetzte Fehler verwenden Host-Fähigkeiten.

## Referenz

- [manifest.json](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/manifest.json)
- [bootstrap.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/bootstrap.js)
- [Cognis](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/modules/external/TECHNICAL.en.md)

- [api/routes/documents/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/routes/documents/index.js)
- [api/consent/onboarding.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/consent/onboarding.js)
- [api/store.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/store.js)
- [cli/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/cli/index.js)

- [Host-Standards für Module und Dokumentation](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/standard/TECHNICAL.de.md)
