# Flachau Freitag V2: Resolume und Companion

Diese Belegung gehört ausschließlich zur Komposition `Flachau_2026_FREITAG_V2`. Companion steuert das lokale Resolume REST API über `127.0.0.1:8080`; Resolume darf dabei für externe Zugriffe auf `0.0.0.0` gebunden sein. Der Controller verwendet OSC auf `127.0.0.1:17301` und zeigt seinen Status unter `http://127.0.0.1:17302/health`.

## Companion-Seiten

| Seite | Resolume-Reiter |
| --- | --- |
| 10 | Störung_Notfall |
| 11 | FR Vorprogramm |
| 12 | Münchner Freiheit |
| 13 | LOONA |
| 14 | Lou Bega |
| 15 | Boney M |
| 16 | FR Nachprogramm |
| 17 | Utility |
| 18 | VJ Reserve |
| 19 | empty |
| 20 | Kamera FX Live |

Die Seiten 10 bis 20 sind für das Show-Stream-Deck XL `A00NA43330VNFN` und den XL-Emulator freigegeben. Jede Seite nutzt 8 Spalten und 4 Reihen. Links stehen immer `UP`, `PAGE/HOME`, `DOWN` und unten `NOTFALL`. Reihe 3 enthält an denselben sieben Positionen die Content-Wall-Kameraeffekte; Reihe 4 enthält die IMAG-Kameraeffekte. Die neun Clip-Tasten liegen in den ersten zwei Reihen. `BANK` blättert innerhalb eines Reiters.

Die Kameratasten starten bei Bedarf automatisch den Live-Eingang. Auf allen Seiten nutzen sie die leichten Presets aus `Kamera FX Live`, auch wenn ein Künstlerreiter ausgewählt ist. Auf der Content Wall stehen Clean, Mono, Kontrast, Eisblau, Warm, RGB Soft und Spiegel bereit; auf IMAG Clean, Kontrast, Mono, Eisblau, Warm, RGB Soft und Live. Die Presets verwenden keine zeitlichen Effekte wie Trails, Stop Motion oder Freeze; die Video Router arbeiten mit 1920 × 1080 Pixeln. Die tatsächliche Ausgabe-Bildrate muss während einer Probe im Resolume-FPS-Monitor geprüft werden. Ein neues Content-Visual beendet die vorherige Content-Kamera; eine neue Content-Kamera beendet das vorherige Visual. IMAG-Look und IMAG-Overlay können absichtlich zusammenlaufen. `IMAG FX AUS` entfernt den Look und lässt den Live-Eingang aktiv. Die Notfalltaste öffnet die Notfallseite, startet aber noch keine Meldung.

Beim Blättern bleibt das laufende Bild stehen. Wenn mehrere Seitentasten kurz nacheinander gedrückt werden, gilt die letzte Auswahl; ältere noch ladende Anforderungen werden abgebrochen.

Auf den Werbeseiten gibt es `WERB. START`, `WERB. WEITER` und `LOOP STOP`. Die Reihenfolge und Zeiten stehen in `PREPOST_PLAN.json`: der erste Freitag-Vorprogrammclip läuft 132,16 Sekunden, die eingestreuten Hochformat-After-Videos jeweils 10 Sekunden. Das Vorprogramm kann im Hintergrund weiterlaufen, wenn man Companion-Seiten wechselt. Bei einem Sprung von einem anderen Resolume-Reiter zum nächsten Werbeclip kann Resolume die alte Clip-Liste festhalten; der Controller lädt dann den Werbereiter neu. Dabei kann für ungefähr eine Sekunde Schwarz erscheinen. Auch das manuelle Starten der ersten Spalte in Resolume wird vom Scheduler erkannt. Der Resolume-Autopilot wird während der Werbeschleife abgeschaltet und danach wiederhergestellt.

## Start und Wiederherstellung

`run_friday.ps1` startet den Controller nur, wenn Companion läuft und genau diese Freitag-Komposition in Resolume geöffnet ist. `install_startup.ps1` legt dafür eine Verknüpfung im Windows-Autostart an. Bei einer anderen Komposition beendet sich der Freitag-Controller automatisch. Die frühere Autostart-Verknüpfung `KM Flachau Controller.lnk` wurde auf diesem PC in `KM Flachau Controller.lnk.disabled` umbenannt.

Die Companion-Seiten sind einzeln unter `companion/pages/` exportiert. `resolume/Flachau_2026_FREITAG_V2.avc` ist eine Sicherung der beim Aufbau geöffneten Komposition. Die Medien selbst sind wegen ihrer Größe nicht im Repository enthalten. `SHOW_MANIFEST.json` enthält die Clip-IDs und Pfade für die Steuerung.
