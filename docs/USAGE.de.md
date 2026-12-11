# Anwendung

Lesen Sie veröffentlichte Rechtstexte und stimmen Sie deren aktuellen Fassungen ausdrücklich zu.

## Voraussetzungen

Öffentliche Rechtstexte sind ohne Anmeldung lesbar. Zustimmungen gehören zum angemeldeten Konto; Veröffentlichung und kontoübergreifende Berichte benötigen Administratorrechte.

## Beispiele

**Veröffentlichte Dokumente lesen und akzeptieren**

1. Nutzungsbedingungen, Datenschutzerklärung oder EULA über einen veröffentlichten Fußzeilenlink öffnen. Er zeigt den aktuellen Text; ein fehlender Link kann bedeuten, dass das Dokument nicht veröffentlicht ist.
2. Bei einer erneuten Zustimmungsanfrage alle erforderlichen Dokumente öffnen. Wiederkehrende Nutzer können den Vergleich zur früher akzeptierten Fassung lesen, sofern sie verfügbar ist.
3. Alle erforderlichen Kontrollkästchen auswählen und online zustimmen. Ablehnen meldet ab; Lesen oder Schließen einer Anleitung erfasst keine Zustimmung.

**Rechtstexte bei der Registrierung prüfen**

1. Das Registrierungsformular ausfüllen und Konto erstellen wählen. Sind Rechtstexte veröffentlicht, öffnet Cognis vor der Kontoerstellung den Zustimmungsdialog.
2. Jeden Dokumentlink öffnen und die aktuelle Fassung lesen. Bei Zustimmung das zugehörige Kontrollkästchen auswählen. Erst wenn alle Kästchen ausgewählt sind, können Sie fortfahren.
3. Absenden wählen, um die Registrierung fortzusetzen, oder mit Abbrechen zum Formular zurückkehren, ohne ein Konto zu erstellen.

**Als Administrator entwerfen, prüfen und veröffentlichen**

1. Den Rechtsbereich der Administration öffnen. Für ein unveröffentlichtes Dokument Hinzufügen wählen oder vorhandenes Markdown bearbeiten.
2. Verfassen und Vorschau zur Prüfung verwenden. Die Vorschau veröffentlicht nichts.
3. Im Menü ausstehender Änderungen Speichern wählen, um zu veröffentlichen. Dadurch entsteht eine Dokumentversion und Zustimmungsstände werden neu berechnet. Verwerfen stellt den veröffentlichten Text wieder her oder schließt einen neuen ungespeicherten Editor.
4. Die Zustimmungsübersicht eines veröffentlichten Dokuments öffnen. Konten suchen, Alle, Akzeptiert oder Ausstehend wählen und akzeptierte mit aktueller Version vergleichen. Unveröffentlichte Dokumente benötigen keinen Zustimmungsbericht.

Administratoren können Dokumente, Nutzer den eigenen Zustimmungsstatus abfragen:

```sh
cognisctl modules:terms-of-service:documents
cognisctl modules:terms-of-service:consent
```

Die Befehle lesen den Status und veröffentlichen oder akzeptieren nichts.

## Erwartete Ergebnisse

Eine Zustimmung gilt für die exakte veröffentlichte Fassung. Eine neue verpflichtende Fassung benötigt neue Zustimmung; Anleitung und Vorschau stimmen niemals stellvertretend zu und veröffentlichen nichts automatisch.

## Fehlerbehebung

Eine erforderliche Zustimmung benötigt eine Online-Serverprüfung. Verbinden Sie sich bei verweigertem Offline-Zugriff erneut und prüfen Sie die Anforderungen; gespeicherter Text beweist keine Zustimmung.
