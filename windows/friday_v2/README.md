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

## Speed-Regler und LOONA-Auswahl

Die Startseite `http://<PC-IP>:8080/` zeigt unter dem bestehenden Speed-Regler die fünf LOONA-Visuals und zwei Logos für die Content Wall. Ein Klick startet den Clip über denselben Freitag-Controller wie Companion-Seite 13 und beendet den vorherigen Content-Wall-Clip. IMAG bleibt aktiv. `CONTENT AUS` leert nur die Content-Gruppe. Der grün markierte Button zeigt den gerade laufenden LOONA-Clip.

Zum Schalten ist derselbe lokale Zugangscode wie für Kamera FX erforderlich; er liegt auf dem Show-PC in `%APPDATA%\KM_Flachau\camera_fx_access.json`. Im Browser einmal eingeben und `CODE OK` drücken. Die Speed-Kalibrierung bleibt im jeweiligen Browser gespeichert. Für externe Geräte muss Port 17303 wie im Abschnitt Einrichtung freigegeben sein. Der Controller liefert `GET /show/loona` für den Status und `POST /show/loona` für `{"action":"play","id":<Clip-ID>}` oder `{"action":"off"}`.

## Kamera FX Performance

Die bestehende Resolume-Weboberfläche wurde um **KAMERA FX** erweitert. Sie liegt unter `http://<PC-IP>:8080/resolume-control.html?fx=1`; für die kompakte Liveansicht `&performance=1` anhängen. Der Controller stellt den gemeinsamen Zustand und die Befehle auf Port `17303` bereit. Der Zugangscode liegt nur lokal in `%APPDATA%\KM_Flachau\camera_fx_access.json` und wird in der Oberfläche einmal eingegeben. PC, iPad und Companion sehen denselben Effektzustand. Beim Wechsel zur FX-Ansicht pausiert der bisherige große Composition-Abruf der Browseroberfläche und setzt beim Rückwechsel wieder ein.

In Resolume liegen fünf zusätzliche Video-Router-Clips auf **Content Camera Remix** (Content-Gruppe) und fünf auf **Imag Looks** (Imag-Gruppe). Ihr Signal kommt aus **Imag Input**. Der Content-Wall-Effekt wird auf Layer 4 über dem laufenden Content auf Layer 3 eingeblendet. IMAG bleibt in dieser Composition ein gemeinsames Bild für beide Hochformat-Screens; `LEFT` und `RIGHT` lassen sich ohne Änderung des Advanced Output nicht getrennt schalten. Das Advanced Output wurde nicht geändert.

| Content Wall | IMAG |
| --- | --- |
| Random Position; Camera Multiplication; Flying Camera; Camera Tunnel; Split & Slice | Digital Glitch; Beat Zoom; Mirror Kaleidoscope; Echo Trails; Shake Distortion |

**Flying Camera**, **Beat Zoom** und die Kaleidoskop-Rotation laufen über Resolumes native Parameteranimation. Random Position und Shake setzen begrenzte Steuerimpulse; sie ändern keine Videoframes im Browser. Geschwindigkeit, Intensität und Opacity werden je Ziel getrennt gespeichert. Die Wall-Multiplikation bietet 2, 4 oder 9 Bilder und optional einen automatischen Layoutwechsel. BPM Sync verwendet das in Resolume eingestellte Tempo; **TAP BPM** ändert dieses Tempo für die ganze Composition. Glitch, Trails und Tunnel sind bewusst stärkere Effekte. Die tatsächliche Ausgabe-Bildrate muss am Resolume-FPS-Monitor bei einer Probe geprüft werden.

**PANIC** beendet nur die zehn neuen FX-Clips. Content-Visual, Kameracapture und IMAG-Overlay bleiben aktiv. Wenn der Controller den vorherigen Kameralook kennt, stellt er ihn wieder her; nach einem Controller-Neustart bleibt das rohe Livebild stehen. **RESET** beendet den Effekt des jeweiligen Ziels und stellt dessen Standardparameter wieder her. `HOLD` aktiviert einen Effekt nur während des Tastendrucks, `LATCH` schaltet ihn durch Antippen um.

Auf Companion-Seite **20** öffnet `PERF FX` die Seite **21** mit zehn Effekt-Tasten, HOLD/LATCH, AUTO, RANDOM, RESET und PANIC. Seite **22** steuert die Parameter. Die Navigation und der Notfallknopf bleiben auf allen Seiten an den festen Positionen. Die Stream-Deck-XL-Gruppe und der Emulator sind für Seiten **10–22** freigegeben; aktive Effekte und AUTO/BPM Sync liefern Companion-Feedback.

### Einrichtung und Schnittstellen

1. `install_camera_fx_web.ps1` kopiert HTML, CSS und JavaScript in den Resolume-Webserver-Ordner. Die Dateien sind auf diesem Show-PC bereits installiert.
2. `companion/import_pages.mjs` importiert die Seiten 10–22 und gibt sie für das Stream Deck XL frei. Das ist auf diesem PC bereits erledigt.
3. Für Zugriffe vom iPad muss **einmalig** `install_camera_fx_firewall.ps1` in einer PowerShell **als Administrator** ausgeführt werden. Die Regel erlaubt TCP 17303 nur aus dem lokalen Subnetz. Dieser Schritt konnte aus der aktuellen Sitzung ohne Administratorrechte nicht ausgeführt werden. Resolumes Webserver muss selbst vom iPad über Port 8080 erreichbar sein.
4. Im FX-Bereich unter **SETUP** können die Kamera-Layer und die zehn Video-Router-Clips zugeordnet werden. Die Zuordnung steht zentral in `CAMERA_FX_CONFIG.json`, die Bedienwerte in `CAMERA_FX_SETTINGS.json`; Effektparameter-IDs werden aus Resolume gelesen.

Die HTTP-Schnittstelle verwendet `X-KM-FX-Token` aus der lokalen Zugangsdatei: `GET /fx/status`, `GET /fx/setup`, `POST /fx/command` und `POST /fx/setup` auf Port 17303. Beispiele für Befehle: `{"target":"wall","action":"select","key":"random"}`, `{"target":"imag","action":"set","name":"opacity","value":0.7}` und `{"action":"panic"}`. Companion nutzt lokal OSC-Pfade wie `/km/fri/fx/wall/press/random` und `/km/fri/fx/wall/release/random` über den bestehenden Port 17301.

Die Seiten 10 bis 20 sind für das Show-Stream-Deck XL `A00NA43330VNFN` und den XL-Emulator freigegeben. Jede Seite nutzt 8 Spalten und 4 Reihen. Links stehen immer `UP`, `PAGE/HOME`, `DOWN` und unten `NOTFALL`. Reihe 3 enthält an denselben sieben Positionen die Content-Wall-Kameraeffekte; Reihe 4 enthält die IMAG-Kameraeffekte. Die neun Clip-Tasten liegen in den ersten zwei Reihen. `BANK` blättert innerhalb eines Reiters.

Die Kameratasten starten bei Bedarf automatisch den Live-Eingang. Auf allen Seiten nutzen sie die leichten Presets aus `Kamera FX Live`, auch wenn ein Künstlerreiter ausgewählt ist. Auf der Content Wall stehen Clean, Mono, Kontrast, Eisblau, Warm, RGB Soft und Spiegel bereit; auf IMAG Clean, Kontrast, Mono, Eisblau, Warm, RGB Soft und Live. Die Presets verwenden keine zeitlichen Effekte wie Trails, Stop Motion oder Freeze; die Video Router arbeiten mit 1920 × 1080 Pixeln. Die tatsächliche Ausgabe-Bildrate muss während einer Probe im Resolume-FPS-Monitor geprüft werden. Ein neues Content-Visual beendet die vorherige Content-Kamera; eine neue Content-Kamera beendet das vorherige Visual. IMAG-Look und IMAG-Overlay können absichtlich zusammenlaufen. `IMAG FX AUS` entfernt den Look und lässt den Live-Eingang aktiv. Die Notfalltaste öffnet die Notfallseite, startet aber noch keine Meldung.

Beim Blättern bleibt das laufende Bild stehen. Wenn mehrere Seitentasten kurz nacheinander gedrückt werden, gilt die letzte Auswahl; ältere noch ladende Anforderungen werden abgebrochen.

Auf den Werbeseiten gibt es `WERB. START`, `WERB. WEITER` und `LOOP STOP`. Die Reihenfolge und Zeiten stehen in `PREPOST_PLAN.json`: der erste Freitag-Vorprogrammclip läuft 132,16 Sekunden, die eingestreuten Hochformat-After-Videos jeweils 10 Sekunden. Das Vorprogramm läuft im Hintergrund weiter, wenn man direkt in Resolume oder über Companion zu einem anderen Reiter wechselt. Während der Schleife blättert Stream Deck nur durch Companion-Seiten und lädt keine anderen Resolume-Reiter; ein gedrückter Künstlerclip schaltet weiterhin wie gewohnt um. Wechselt man direkt in Resolume den Reiter, kann Resolume beim nächsten Werbeclip die Clip-Liste des zuvor geöffneten Reiters noch anzeigen und einzelne Slots kurz mit HTTP 404 melden; der Controller wartet auf die Werbeclips und lädt den Reiter bei Bedarf neu. Dabei kann für ungefähr eine Sekunde Schwarz erscheinen. Das manuelle Starten einer Werbespalte oder eines einzelnen Werbeclips in Resolume wird erkannt; die Liste läuft ab dieser Position nach den geplanten Sekunden weiter. Bei einem einzelnen Clip bleibt der andere Screen bis zur nächsten Position wie manuell eingestellt. Der Resolume-Autopilot wird während der Werbeschleife abgeschaltet und danach wiederhergestellt.

## Start und Wiederherstellung

`run_friday.ps1` startet den Controller nur, wenn Companion läuft und genau diese Freitag-Komposition in Resolume geöffnet ist. `install_startup.ps1` legt dafür eine Verknüpfung im Windows-Autostart an. Bei einer anderen Komposition beendet sich der Freitag-Controller automatisch. Die frühere Autostart-Verknüpfung `KM Flachau Controller.lnk` wurde auf diesem PC in `KM Flachau Controller.lnk.disabled` umbenannt.

Die Companion-Seiten sind einzeln unter `companion/pages/` exportiert. `resolume/Flachau_2026_FREITAG_V2.avc` ist eine Sicherung der beim Aufbau geöffneten Komposition. Die Medien selbst sind wegen ihrer Größe nicht im Repository enthalten. `SHOW_MANIFEST.json` enthält die Clip-IDs und Pfade für die Steuerung.
