# Knaus Media – Resolume Flachau 2026

Showumgebung für **Resolume Arena**, **Bitfocus Companion** und **Stream Deck XL**. Enthalten sind die gespeicherte Arena-Composition, das Flachau-Output-Preset, die Show-Steuerung und die Companion-Seiten. Stand: **2. Dezember 2026**.

## Windows-Show mit Vor- und Nachprogramm

Die aktuelle Windows-Fassung liegt unter [windows/](windows/README.md). Sie enthält die DXV-Komposition, den dazu passenden Controller und die Companion-Seiten **113–115** für Vor-/Nachprogramm, Boney M und LOONA. Auf der FX-Seite **112** öffnet **VOR/NACH** die Steuerseite 113; von „Friday Live“ aus führen zwei Tasten direkt zu den neuen Künstlerseiten. Die ursprüngliche Mac-Fassung in den übrigen Ordnern bleibt erhalten.

## Aktueller Umfang

- 3840 × 2160 bei 50 fps; getrennte Gruppen **Content** und **Imag**.
- Künstler-Visuals auf **Content Overlay**, Hochformat-Visuals auf **Imag Overlay**.
- Ein gemeinsamer ATEM-Eingang auf **Imag Input**, darüber wiederverwendbare Kamera-Looks.
- Zwölf Showseiten **100–111**, jeweils 8 × 4 Tasten mit **30 px** Schrift; feste Kamerapositionen und Content-Bänke.
- Globale FX-Seite **112**, sechs BPM-Strobes je Ziel, getrennt für Main und IMAG. **Gedrückthalten aktiviert; Loslassen beendet den Effekt.**
- Notfallmeldungen nur auf IMAG. Die Notfallseite bleibt ohne Kamera-/Strobe-Tasten; laufende Notfallmeldungen sperren IMAG-Strobes.
- Content startet unabhängig davon, welcher Layer in Arena ausgewählt ist. Gruppenzuordnung und tatsächliches Laden der Medien werden geprüft.

## Dateien

| Pfad | Inhalt |
|---|---|
| [resolume/](resolume/) | Gespeicherte `Flachau_2026.avc` einschließlich zwölf Strobe-Effekten und zuletzt gespeichertes Advanced-Output-Preset |
| [controller/](controller/) | Aktueller lokaler Steuerdienst, Show-Manifest und FX-Zuordnung |
| [companion/pages/](companion/pages/) | Dreizehn native Einzelseiten für Companion, Seiten 100–112 |
| [companion/Flachau_SHOW_ONLY.companionconfig](companion/Flachau_SHOW_ONLY.companionconfig) | Bereinigtes Gesamtprofil mit Showseiten und XL-Emulator; Plätze 1–99 sind leer |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Bedienung, Routing und Strobes |
| [docs/RESTORE.md](docs/RESTORE.md) | Einrichtung und Wiederherstellung |
| [docs/CLIP_ZUORDNUNG.csv](docs/CLIP_ZUORDNUNG.csv) | Vollständige Einzelclip-Zuordnung mit Bank und Tastenposition |
| [validation/](validation/) | Protokolle der bereits durchgeführten Funktionsprüfungen und Prüfsumme der Composition |
| [docs/initial_status/](docs/initial_status/) | Unveränderte ursprüngliche Bestandsaufnahme vom 30. November; historischer Planungsstand |
| [docs/inventory/](docs/inventory/) | Inventar des installierten Resolume-Effekt- und Source-Katalogs |

Videodateien, Künstler-Medien, Zugangsdaten, PTZ-Konfigurationen anderer Anwendungen und die umfangreichen lokalen Debug-Snapshots sind nicht enthalten. Die Composition und das Show-Manifest enthalten Medienreferenzen auf den Show-Rechner; die Dateien müssen dort verfügbar sein. Auf einem anderen Rechner müssen Pfade und Hardware-Zuordnungen angepasst werden.

## Start und Prüfung

Geprüft mit **Arena 7.29.0 rev33052**, **Companion 5.1.3** und **Node.js 26**. Keine zusätzlichen npm-Pakete erforderlich.

```sh
npm run check
npm test
npm start
```

`check` und `test` arbeiten lokal ohne Showausgabe. `start` verbindet den Controller mit den laufenden lokalen Apps und setzt die projektbezogenen Strobes auf Aus. Nur eine Controller-Instanz gleichzeitig starten; auf dem Show-Mac läuft bereits ein LaunchAgent.

| Dienst | Adresse |
|---|---|
| Arena REST | `http://127.0.0.1:8080/api/v1` |
| Companion | `http://127.0.0.1:7001` |
| XL-Emulator | `http://127.0.0.1:7001/emulator/km-show-xl` |
| Controller-Status | `http://127.0.0.1:17302/health` |
| Lokale Companion-Befehle | UDP `127.0.0.1:17301` |

Die Showsteuerung verwendet dokumentierte Arena-REST-Funktionen. Die Companion-Verbindung `km_show` transportiert lokale Controller-Befehle; sie ist zusammen mit dem Controller erforderlich. Die BPM-Animation selbst läuft in Arena. Ein Audioeingang allein ist keine automatische BPM-Erkennung.

## Signalführung

ATEM Constellation 8K, Produktionsstandard **2160p50**. Ein gemischtes Kamerasignal geht in Resolume, zwei unabhängige Ausgänge zurück zum ATEM. Mainwall: **2688 × 1536**; IMAG links und rechts: jeweils **1024 × 1536**, mit identischem Inhalt. BUNT. wird extern am ATEM umgeschaltet.

Die Audio-/Capture-Geräte und die tatsächlichen Ausgabegeräte sind rechnerabhängig und müssen vor Ort zugewiesen werden. Für Import und Inbetriebnahme siehe [RESTORE.md](docs/RESTORE.md).
