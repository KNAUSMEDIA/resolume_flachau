# Flachau 2026: Windows-Show

Diese Fassung gehört zur Resolume-Komposition [Flachau_2026_DXV_Windows.avc](resolume/Flachau_2026_DXV_Windows.avc). Der Controller und die Companion-Seiten verwenden deren Clip- und Reiter-IDs. Die ursprüngliche Mac-Fassung liegt weiterhin im Repository-Stamm.

## Inhalt

| Datei | Zweck |
|---|---|
| [Resolume-Komposition](resolume/Flachau_2026_DXV_Windows.avc) | Vier zusätzliche Reiter für Freitag/Samstag vor und nach dem Event, mit DXV-Medienpfaden |
| [Controller](controller/bridge.mjs) und [Ablaufplan](controller/PREPOST_PLAN.json) | Start ab Position 1, feste Excel-Sekunden, automatischer Endlosdurchlauf und Stop/Schwarz |
| [FX-Seite 112](companion/pages/PAGE_112.companionconfig) | Enthält die Taste **VOR/NACH** |
| [Seite 113](companion/pages/PAGE_113.companionconfig) | Vier Starttasten, Stop/Schwarz, Rückkehr zur FX- sowie Freitag-/Samstagsshow |
| [Gesamtprofil](companion/Flachau_SHOW_ONLY_Windows.companionconfig) | Seiten 100–113 für eine neue Companion-Instanz; keine PTZ-Verbindungen oder Geräte-Seriennummern |
| [Zuordnung](docs/PrePost_Zuordnung.csv) | Medien und Reihenfolge der Vor- und Nachprogramme |

Die Videodateien selbst sind nicht auf GitHub. Die Komposition verweist auf `D:\Flachau_2026_Opening\Bevor_MOV`, `D:\Flachau_2026_Opening\After_MOV` und die Künstlerdateien unter `D:\Flachau_2026_Opening\02_Flachau_2026\01_Visuals\01_Visuals_DJs`. Auf einem anderen Rechner müssen diese Pfade neu verknüpft und der Ablaufplan bei geänderten Clip-IDs aktualisiert werden.

## In Betrieb nehmen

1. Die Windows-Komposition in Resolume Arena öffnen und die Medienpfade prüfen. REST auf Port 8080 aktivieren.
2. In einer bestehenden Companion-Instanz die beiden Einzelseiten auf **112** und **113** importieren und die Verbindungen `arena` und `km_show` den vorhandenen Verbindungen zuordnen. Seite 113 für das Stream Deck freigeben. Für eine neue Instanz kann stattdessen das Gesamtprofil importiert werden; ein vollständiger Import ersetzt die dortige Konfiguration.
3. Den Windows-Controller mit Node.js 26 aus dem Repository-Stamm starten: `node windows/controller/bridge.mjs`. Er verbindet sich mit Companion auf `127.0.0.1:8000/trpc`, Arena auf Port 8080 und nimmt Befehle auf UDP 17301 entgegen. `run_controller.ps1` wartet beim Windows-Login auf beide Programme und startet den Controller erneut, falls er beendet wird. Nur eine Controller-Instanz gleichzeitig starten.

Die vier Starttasten beginnen ihre Liste jeweils bei Position 1. Nach dem letzten Eintrag beginnt sie erneut. Die Zeiten entsprechen `AblaufplanScreens.xlsx`. Bei der ersten Vorprogramm-Position wechseln „Unser Flachau“ und „Sommer Hero“ pro Listendurchlauf; ihr Ton läuft über Resolume. Im Nachprogramm bleibt die Mitte schwarz. **STOP SCHWARZ** wählt den Utility-Reiter und leert die aktiven Layer. **FR SHOW** und **SA SHOW** öffnen die jeweilige Showseite.

Die aktuelle Windows-Installation wurde mit allen vier Starts, Stop/Schwarz, der Navigation zu den Showseiten sowie Clip- und Audiopfaden geprüft. Video- und Audioausgänge sowie Capture-Hardware müssen am Veranstaltungssystem geprüft werden. Ein Git-Pull allein aktualisiert eine bereits laufende Installation nicht automatisch.
