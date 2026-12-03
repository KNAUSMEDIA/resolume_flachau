# Flachau 2026: Windows-Show

Diese Fassung gehört zur Resolume-Komposition [Flachau_2026_DXV_Windows.avc](resolume/Flachau_2026_DXV_Windows.avc). Der Controller und die Companion-Seiten verwenden deren Clip- und Reiter-IDs. Die ursprüngliche Mac-Fassung liegt weiterhin im Repository-Stamm.

## Inhalt

| Datei | Zweck |
|---|---|
| [Resolume-Komposition](resolume/Flachau_2026_DXV_Windows.avc) | Vor-/Nachprogramm-Reiter sowie Freitag-Reiter für Boney M und LOONA |
| [Controller](controller/bridge.mjs) und [Ablaufplan](controller/PREPOST_PLAN.json) | Start ab Position 1, feste Excel-Sekunden, automatischer Endlosdurchlauf und Stop/Schwarz |
| [FX-Seite 112](companion/pages/PAGE_112.companionconfig) | Enthält die Tasten **VOR/NACH** und **VJ RESERVE** |
| [Seite 113](companion/pages/PAGE_113.companionconfig) | Vier Starttasten, Stop/Schwarz, Rückkehr zur FX- sowie Freitag-/Samstagsshow |
| [Freitag-Seite 101](companion/pages/PAGE_101.companionconfig) | Direkte Tasten zu Boney M und LOONA statt der ungenutzten Banktasten |
| [Boney-M-Seite 114](companion/pages/PAGE_114.companionconfig) und [LOONA-Seite 115](companion/pages/PAGE_115.companionconfig) | Künstler-Visuals, Logos und IMAG-Steuerung |
| [VJ-Reserve-Seite 116](companion/pages/PAGE_116.companionconfig) | 102 Reserve-Loops auf acht Bänken sowie zwei IMAG-Live-Eingänge |
| [Gesamtprofil](companion/Flachau_SHOW_ONLY_Windows.companionconfig) | Seiten 100–116 für eine neue Companion-Instanz; keine PTZ-Verbindungen oder Geräte-Seriennummern |
| [Zuordnung](docs/PrePost_Zuordnung.csv) | Medien und Reihenfolge der Vor- und Nachprogramme |
| [Freitag-Zuordnung](docs/Friday_Artists_Zuordnung.csv) | Clip-IDs und Medienpfade für Boney M und LOONA |
| [VJ-Zuordnung](docs/VJ_Reserve_Zuordnung.csv) | Reihenfolge, Clip-IDs und lokale Pfade der Reserve-Loops |

Die Videodateien selbst sind nicht auf GitHub. Die Komposition verweist auf `D:\Flachau_2026_Opening\Bevor_MOV`, `D:\Flachau_2026_Opening\After_MOV`, `D:\Flachau_2026_Opening\VJ_loops\Convert_Resolume`, die DJ-Dateien unter `D:\Flachau_2026_Opening\02_Flachau_2026\01_Visuals\01_Visuals_DJs` und die Freitag-Dateien unter `D:\Flachau_2026_Opening\02_Flachau_2026\02_Visulas_Freitag`. Auf einem anderen Rechner müssen diese Pfade neu verknüpft und die Manifeste bei geänderten Clip-IDs aktualisiert werden.

## In Betrieb nehmen

1. Die Windows-Komposition in Resolume Arena öffnen und die Medienpfade prüfen. REST auf Port 8080 aktivieren.
2. In einer bestehenden Companion-Instanz die Einzelseiten **101** und **112–116** importieren und die Verbindungen `arena` und `km_show` den vorhandenen Verbindungen zuordnen. Seiten 113–116 für das Stream Deck freigeben. Für eine neue Instanz kann stattdessen das Gesamtprofil importiert werden; ein vollständiger Import ersetzt die dortige Konfiguration.
3. Den Windows-Controller mit Node.js 26 aus dem Repository-Stamm starten: `node windows/controller/bridge.mjs`. Er verbindet sich mit Companion auf `127.0.0.1:8000/trpc`, Arena auf Port 8080 und nimmt Befehle auf UDP 17301 entgegen. `run_controller.ps1` wartet beim Windows-Login auf beide Programme und startet den Controller erneut, falls er beendet wird. Nur eine Controller-Instanz gleichzeitig starten.

Die vier Starttasten beginnen ihre Liste jeweils bei Position 1. Nach dem letzten Eintrag beginnt sie erneut. Die Zeiten entsprechen `AblaufplanScreens.xlsx`. Bei der ersten Vorprogramm-Position wechseln „Unser Flachau“ und „Sommer Hero“ pro Listendurchlauf; ihr Ton läuft über Resolume. Im Nachprogramm bleibt die Mitte schwarz. **STOP SCHWARZ** wählt den Utility-Reiter und leert die aktiven Layer. **FR SHOW** und **SA SHOW** öffnen die jeweilige Showseite.

Auf **Boney M** liegen sechs Videos und ein Logo für die Mittelwand. Das Discoball-Video für die seitlichen Wände startet beim Öffnen der Companion-Seite 114 und läuft beim Wechsel der Mittelwand-Clips weiter. Auf **LOONA** liegen fünf DXV-Visuals und drei Logo-Varianten für die Mittelwand. Beim Öffnen der Seite 115 wird ein vorheriges Boney-M-Side-Visual beendet. Die zwei **IMAG LIVE**-Tasten starten wahlweise DeckLink SDI 1 oder SDI 3 auf `Imag Input`; welcher Port das ATEM-Signal führt, muss am Veranstaltungssystem gewählt werden. Die Clip-Audios sind stummgeschaltet, damit die Visuals keine unbeabsichtigte Musik ausgeben.

Die aktuelle Windows-Installation wurde mit allen vier Starts, Stop/Schwarz, der Navigation zu den Showseiten sowie Clip- und Audiopfaden geprüft. Video- und Audioausgänge sowie Capture-Hardware müssen am Veranstaltungssystem geprüft werden. Ein Git-Pull allein aktualisiert eine bereits laufende Installation nicht automatisch.

## VJ Reserve

Der Reiter **VJ Reserve** enthält 102 DXV-Loops aus `D:\Flachau_2026_Opening\VJ_loops\Convert_Resolume` auf der Mittelwand. Alle Loops sind auf Endlosschleife gestellt; vorhandenes Clip-Audio ist stummgeschaltet. Die Reihenfolge und Clip-IDs stehen in [VJ_Reserve_Zuordnung.csv](docs/VJ_Reserve_Zuordnung.csv). Die Videodateien selbst sind nicht Teil des Git-Repositories.

Companion-Seite **116** zeigt je 13 Cues in acht Bänken. Auf der FX-Seite **112** öffnet **VJ RESERVE** diese Seite; **BANK ◀/▶** wechselt die Auswahl, **CONTENT AUS** beendet den Mittelwand-Clip. Unten rechts wählen **IMAG LIVE SDI1** und **IMAG LIVE SDI3** das ATEM-Livebild für die seitlichen Wände. Der angeschlossene Eingang muss an der Veranstaltungshardware geprüft werden. Der neue Reiter und die Seite wurden auf diesem PC mit Clip-Start, Bankwechsel, Loop, Audio-Stummschaltung, Content-Aus und beiden IMAG-Eingängen geprüft.

Bei einer bestehenden Companion-Instanz Seite **116**, die aktualisierte FX-Seite **112** und die Freitag-Seite **101** importieren. Seite **116** für das Stream Deck freigeben. Für eine neue Instanz enthält das Gesamtprofil bereits alle drei Änderungen. Das aktuelle Resolume-Projekt liegt unter [Flachau_2026_DXV_Windows.avc](resolume/Flachau_2026_DXV_Windows.avc).
