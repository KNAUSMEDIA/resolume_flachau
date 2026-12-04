# Flachau 2026: Windows-Show

Diese Fassung gehört zur Resolume-Komposition [Flachau_2026_DXV_Windows.avc](resolume/Flachau_2026_DXV_Windows.avc). Der Controller und die Companion-Seiten verwenden deren Clip- und Reiter-IDs. Die ursprüngliche Mac-Fassung liegt weiterhin im Repository-Stamm.

## Inhalt

| Datei | Zweck |
|---|---|
| [Resolume-Komposition](resolume/Flachau_2026_DXV_Windows.avc) | Vor-/Nachprogramm-Reiter sowie Freitag-Reiter für Boney M und LOONA |
| [Controller](controller/bridge.mjs) und [Ablaufplan](controller/PREPOST_PLAN.json) | Manueller Loop-Start, feste Excel-Sekunden, automatischer Endlosdurchlauf, Werbesprung und Stop/Schwarz |
| [FX-Seite 112](companion/pages/PAGE_112.companionconfig) | Enthält die Tasten **VOR/NACH** und **VJ RESERVE** |
| [Seite 111](companion/pages/PAGE_111.companionconfig) | **UP** öffnet die FX-Seite 112 |
| [Seite 113](companion/pages/PAGE_113.companionconfig) | Vier Reiter-Tasten, **WERBUNG LOOP START**, **WERBUNG WEITER**, Stop/Schwarz und Rückkehr zu FX/Freitag/Samstag |
| [Freitag-Seite 101](companion/pages/PAGE_101.companionconfig) | Direkte Tasten zu Boney M und LOONA statt der ungenutzten Banktasten |
| [Boney-M-Seite 114](companion/pages/PAGE_114.companionconfig) und [LOONA-Seite 115](companion/pages/PAGE_115.companionconfig) | Künstler-Visuals, Logos und IMAG-Steuerung |
| [VJ-Reserve-Seite 116](companion/pages/PAGE_116.companionconfig) | 102 Reserve-Loops auf neun Bänken, zwei IMAG-Live-Eingänge und eine direkte Mix-Taste |
| [Gesamtprofil](companion/Flachau_SHOW_ONLY_Windows.companionconfig) | Seiten 100–116 für eine neue Companion-Instanz; keine PTZ-Verbindungen oder Geräte-Seriennummern |
| [Aktuelle Zuordnung](docs/PrePost_Zuordnung.csv) | Alle 118 Clip-Varianten mit neuer Position, Excel-Position, Zeit und Medienpfad |
| [Ursprüngliche Excel-Zuordnung](docs/PrePost_Excel_Original.csv) | Reihenfolge und Bezeichnungen vor der Ergänzung der After-Clips |
| [Freitag-Zuordnung](docs/Friday_Artists_Zuordnung.csv) | Clip-IDs und Medienpfade für Boney M und LOONA |
| [VJ-Zuordnung](docs/VJ_Reserve_Zuordnung.csv) | Reihenfolge, Clip-IDs und lokale Pfade der Reserve-Loops |
| [Live-Mix-Zuordnung](docs/Live_Mix_Zuordnung.csv) | ATEM-Eingänge und IMAG-Overlay-Cues je Reiter |

Die Videodateien selbst sind nicht auf GitHub. Die Komposition verweist auf `D:\Flachau_2026_Opening\Bevor_MOV`, die aktualisierten Clips unter `D:\Flachau_2026_Opening\Bevor_MOV\aktualisiert`, `D:\Flachau_2026_Opening\After_MOV`, das Bild `D:\Flachau_2026_Opening\Snow_Festival_Logo.png`, `D:\Flachau_2026_Opening\VJ_loops\Convert_Resolume`, die DJ-Dateien unter `D:\Flachau_2026_Opening\02_Flachau_2026\01_Visuals\01_Visuals_DJs` und die Freitag-Dateien unter `D:\Flachau_2026_Opening\02_Flachau_2026\02_Visulas_Freitag`. Auf einem anderen Rechner müssen diese Pfade neu verknüpft und die Manifeste bei geänderten Clip-IDs aktualisiert werden.

## In Betrieb nehmen

1. Die Windows-Komposition in Resolume Arena öffnen und die Medienpfade prüfen. REST auf Port 8080 aktivieren.
2. In einer bestehenden Companion-Instanz die Einzelseiten **101** und **111–116** importieren und die Verbindungen `arena` und `km_show` den vorhandenen Verbindungen zuordnen. Seiten 113–116 für das Stream Deck freigeben. Für eine neue Instanz kann stattdessen das Gesamtprofil importiert werden; ein vollständiger Import ersetzt die dortige Konfiguration.
3. Den Windows-Controller mit Node.js 26 aus dem Repository-Stamm starten: `node windows/controller/bridge.mjs`. Er verbindet sich mit Companion auf `127.0.0.1:8000/trpc`, Arena auf Port 8080 und nimmt Befehle auf UDP 17301 entgegen. `run_controller.ps1` wartet beim Windows-Login auf beide Programme und startet den Controller erneut, falls er beendet wird. Nur eine Controller-Instanz gleichzeitig starten.

Die vier Reiter-Tasten wählen nur das Vor- oder Nachprogramm; dabei wird kein Clip gestartet. **WERBUNG LOOP START** auf Companion-Seite 113 startet die Liste des aktuell ausgewählten Werbe-Reiters bei Position 1. Alternativ kann Spalte 1 dieses Reiters direkt in Resolume ausgelöst werden. Nach dem letzten Eintrag beginnt die Liste erneut. Die 33 ursprünglichen Vorprogramm-Positionen behalten ihre Excel-Reihenfolge und Excel-Sekunden; nur Position 1 läuft mit der vollen Dateilänge. Dort wechseln „Unser Flachau“ (132,16 Sekunden) und „Sommer Hero“ (47 Sekunden) pro Listendurchlauf; ihr Ton läuft über Resolume. Das bislang fehlende Mittelwand-Video an Excel-Position 25 ist jetzt vorhanden. Zusätzlich sind 12 After-Videos am Freitag und 13 am Samstag zwischen den bestehenden Vorprogramm-Einträgen zufällig verteilt. Diese feste Mischreihenfolge ist auch in den Resolume-Spalten sichtbar und bleibt bei jedem Listendurchlauf gleich. Die eingestreuten After-Clips laufen jeweils 10 Sekunden seitlich; in der Mitte erscheint dabei `Snow_Festival_Logo.png`. Auch im Nachprogramm zeigt die Mitte dieses Logo statt Schwarz. Der Controller setzt den nativen Layer-Autopilot während einer Vor- oder Nachprogramm-Schleife aus und stellt ihn beim Stoppen wieder her. **STOP SCHWARZ** wählt den Utility-Reiter und leert die aktiven Layer. **FR SHOW** und **SA SHOW** öffnen die jeweilige Showseite.

Ein bloßer Reiterwechsel in Resolume oder Companion beendet den laufenden Werbe-Loop nicht. Der Controller wählt für jeden folgenden Werbeclip den Werbe-Reiter kurz aus und kehrt dann zum zuvor geöffneten Reiter zurück; dieser kurze Wechsel ist im Resolume-Interface sichtbar. Ein neu gestarteter Künstler-Clip oder eine Kameraauswahl übernimmt die Ausgabe und beendet den Werbe-Loop. **STOP SCHWARZ** beendet ihn ausdrücklich.

**WERBUNG WEITER** auf Seite 113 beendet den aktuellen Eintrag sofort und startet den nächsten Eintrag derselben aktiven Vor- oder Nachprogramm-Liste. Dessen Abspielzeit beginnt neu mit den Sekunden aus Excel. Am Listenende springt die Taste zu Position 1 des nächsten Durchlaufs; die Wechselregel für „Unser Flachau“ und „Sommer Hero“ bleibt erhalten. Ohne aktiven Werbe-Loop zeigt der Controller einen Fehler an und startet keine Liste.

Auf dem Stream Deck stehen **UP** auf jeder Showseite links oben und **DOWN** links in der dritten Reihe. Ab Utility-Seite 111 führt **UP** nacheinander zu FX 112, Vor-/Nachprogramm 113, Boney M 114, LOONA 115 und VJ Reserve 116; von dort führt **UP** zurück zu Utility 111. **DOWN** geht in dieser Folge jeweils eine Seite zurück. Die direkten Tasten **VOR/NACH**, **VJ RESERVE** sowie die Künstler-Tasten auf Freitag 101 bleiben erhalten.

Auf **Boney M** liegen sechs Videos und ein Logo für die Mittelwand. Das Discoball-Video ist ein zuschaltbares IMAG-Overlay. Auf **LOONA** liegen fünf DXV-Visuals und drei Logo-Varianten für die Mittelwand; das weiße Logo ist auch als IMAG-Overlay verfügbar. Die zwei **IMAG LIVE**-Cues wählen DeckLink SDI 1 oder SDI 3 auf `Imag Input`; welcher Port das ATEM-Signal führt, muss am Veranstaltungssystem geprüft werden. Overlay-Audio ist stummgeschaltet.

Die aktuelle Windows-Installation wurde mit allen vier Starts, Stop/Schwarz, der Navigation zu den Showseiten sowie Clip- und Audiopfaden geprüft. Video- und Audioausgänge sowie Capture-Hardware müssen am Veranstaltungssystem geprüft werden. Ein Git-Pull allein aktualisiert eine bereits laufende Installation nicht automatisch.

## VJ Reserve

Der Reiter **VJ Reserve** enthält 102 DXV-Loops aus `D:\Flachau_2026_Opening\VJ_loops\Convert_Resolume` auf der Mittelwand. Alle Loops sind auf Endlosschleife gestellt; vorhandenes Clip-Audio ist stummgeschaltet. Die Reihenfolge und Clip-IDs stehen in [VJ_Reserve_Zuordnung.csv](docs/VJ_Reserve_Zuordnung.csv). Die Videodateien selbst sind nicht Teil des Git-Repositories.

Companion-Seite **116** zeigt je 13 Cues in neun Bänken. Auf der FX-Seite **112** öffnet **VJ RESERVE** diese Seite; **BANK ◀/▶** wechselt die Auswahl, **CONTENT AUS** beendet den Mittelwand-Clip. Unten rechts wählen **IMAG LIVE SDI1** und **IMAG LIVE SDI3** das ATEM-Livebild. **IMAG MIX** blendet einen VJ-Loop über das Livebild und schaltet ihn beim nächsten Druck wieder aus. Über **FX** sind auch Livebild und Effekte auf der Content Wall erreichbar.

Bei einer bestehenden Companion-Instanz Seite **116**, die aktualisierte FX-Seite **112** und die Freitag-Seite **101** importieren. Seite **116** für das Stream Deck freigeben. Für eine neue Instanz enthält das Gesamtprofil bereits alle drei Änderungen. Das aktuelle Resolume-Projekt liegt unter [Flachau_2026_DXV_Windows.avc](resolume/Flachau_2026_DXV_Windows.avc).

## Livebild und Künstler-Overlay

Beim Öffnen der Künstler- und DJ-Seiten startet IMAG mit dem ATEM-Livebild auf **SDI 1**. Wird auf einer Seite **ATEM LIVE SDI 3** gewählt, bleibt SDI 3 beim Wechsel zu einem anderen Act ausgewählt; **ATEM LIVE SDI 1** schaltet zurück. Beide Cues befinden sich in den Clip-Bänken der jeweiligen Seite. Die Mittelwand-Visuals bleiben unabhängig davon über die normalen Content-Cues steuerbar.

Jede Künstler- und DJ-Seite hat mindestens einen **IMAG MIX**-Cue. Er legt ein Künstler-Visual mit reduzierter Deckkraft über das Livebild; ein zweiter Druck auf denselben Cue entfernt es. Bei Rewi und Glockenbach sind mehrere Hochformat-Visuals als Mix verfügbar. Boney Ms Discoball startet nicht mehr automatisch. Auf der Reserve-Seite gibt es zusätzlich eine direkte **IMAG MIX**-Taste unten rechts.

Die Taste **ZIEL MAIN/IMAG** bestimmt, auf welchen Ausgang die sieben unteren Kamera-Look-Tasten wirken. Bei **MAIN** ersetzt ein Livebild-Look das laufende Content-Visual; **CAM AUS** beendet den Look. Danach bleibt die Content Wall leer, bis ein Visual gestartet wird. Bei **IMAG** ändern die Looks das seitliche Livebild; **FX AUS** stellt das unverfremdete Livebild wieder her. Die IMAG-Mix-Cues bleiben bei beiden Wechseln eingeschaltet. Die vorhandenen Show- und Notfallseiten behalten ihre eigenen Visual-Cues.

**Content Wall:** Wählt man ein Visual, startet es zuerst und die aktive Kameraebene wird danach beendet. Wählt man einen Kamera-Look, startet er zuerst und das bisherige Visual wird danach beendet. Dadurch bleibt kein verdeckter Clip unter der Kamera aktiv. Das gilt auch bei direkten Clip-Klicks in Resolume: Der Controller erkennt mehrere aktive Content-Ebenen und beendet die bisherige Ebene. **CONTENT AUS** beendet alle Clips in der Content-Gruppe. Diese Exklusivschaltung betrifft nur die Content Wall; IMAG-Livebild und IMAG MIX laufen unabhängig weiter.

Auf diesem PC wurden Content plus IMAG-Livebild plus Overlay, der Content-Kameraeffekt, der Wechsel zwischen SDI 1 und SDI 3, Rewis Hochformat-Mix, Boney Ms Discoball, LOONAs Logo-Mix sowie die Effekte aus dem jeweils geöffneten Reiter geprüft. Die tatsächlichen ATEM-Signale und die LED-Ausgänge müssen am Veranstaltungssystem kontrolliert werden.
