# Hardware und Signalführung

Planungsstand 30.11.2026. Alle Portnummern unten sind **Reservierungsvorschläge**, keine ausgelesene ATEM-Konfiguration. Im Audit wurden keine Hardwareeinstellungen verändert.

## Vorgabe und bisheriger Nachweis

| Bestandteil | Vorgabe | Tatsächlich geprüft |
|---|---|---|
| Rechner | MacBook Pro M5 Pro, 64 GB RAM | Nutzervorgabe, Hardware nicht separat inventarisiert |
| Software | Arena | 7.29.0.33052 installiert und erreichbar |
| Zentrale Verteilung | Blackmagic ATEM Constellation 8K | Modell als Nutzervorgabe, Gerät nicht verbunden/abgefragt |
| Produktionsstandard | 3840 × 2160 progressive, 50 Hz | Arena-Framerate 50 eingestellt; ATEM-Modus nicht ausgelesen |
| Capture | ein gemischtes ATEM-Kamerasignal | kein entsprechendes Gerät im aktuellen Source-Katalog |
| Rückwege | zwei unabhängige UHD50-Signale | physische Playback-/Display-Geräte und Formate nicht über API verifiziert |
| LED-Prozessoren | Main 2688 × 1536; zweimal IMAG 1024 × 1536 | Geräte, Eingangsformate und Mappingdateien offen |

Im Source-Katalog sind nur `MacBook Pro-Kamera` und `OBS Virtual Camera` als `Capture Devices` aufgeführt. Dies bestätigt ihre Enumeration, nicht ein laufendes Bild oder unterstützte UHD50-Modi. Ein ATEM-SDI-Signal muss über geeignete Capture-Hardware in den Rechner gelangen. Der ATEM-Ethernetanschluss wird nicht als Video-Capture-Eingang behandelt.

## Verbindungsplan

| Logischer Weg | Vorgeschlagene Ports | Inhalt / Bedingung |
|---|---|---|
| Kamera-Schnitt | ATEM M/E 1 | ausschließlich Kameras und freigegebene direkte Quellen |
| ATEM → Resolume | AUX 1 → 12G-SDI-Capture In | M/E-1-Kameramix in 2160p50, ohne Resolume-Rückwege |
| Resolume Main → ATEM | Playback Out A bzw. Display/Converter A → SDI Input 31 | `Resolume Main`, UHD50 mit Main-Nutzrechteck |
| Resolume IMAG → ATEM | Playback Out B bzw. Display/Converter B → SDI Input 32 | `Resolume Imag`, UHD50 mit einem IMAG-Nutzrechteck |
| BUNT. Main | SDI Input 33, nach Abstimmung | eigener Bildregie-/Content-Feed |
| BUNT. IMAG | SDI Input 34, nur falls zugeliefert | zweiter Feed; alternativ extern vereinbarte Quelle |
| Main LED | AUX 2 → Main-Prozessor | Input 31, BUNT. oder externer Fallback |
| IMAG Left | AUX 3 → linker Prozessor | Input 32 oder vereinbarte Alternativquelle |
| IMAG Right | AUX 4 → rechter Prozessor | identische Quelle und Pixelmap wie links |

Die Rückwege werden separat beschriftet, auf Multiview kontrolliert und auf verschiedene ATEM-Eingänge geführt. Ein Splitter erzeugt keine zwei unabhängigen Resolume-Busse. Die IMAG-Vervielfachung erfolgt dagegen bewusst **nach** Resolume durch zwei gleich geroutete ATEM-Ausgänge oder eine geeignete Verteilung. Bei einer gemeinsamen Prozessorlösung muss deren doppelte Wall-Zuordnung dokumentiert werden.

Im Kameramix werden die beiden Resolume-Rückwege ausgeschlossen. Ein allgemeines ATEM-Programmsignal ist als Capture ungeeignet, wenn dieses Programm später Resolume enthalten kann. Auch beim BUNT.-Takeover darf der Captureweg nicht versehentlich auf einen eigenen Return geschaltet werden. Routingfreigabe anhand einer Quellen-/Zieltabelle durch die Bildregie.

Die [Herstellerspezifikation des Constellation 8K](https://www.blackmagicdesign.com/products/atemconstellation8k/techspecs/W-ABP-08) beschreibt 40 Eingänge und 24 AUX-Ausgänge im HD/UHD-Betrieb, 12G-SDI, 2160p50 sowie Eingangssynchronisation/-formatwandlung. Die Portplanung gilt für UHD-Betrieb; 8K-Modus und dessen Ressourcenbündelung sind nicht vorgesehen. Eine Formatwandlung ersetzt keinen korrekten Ausgangsstandard und garantiert keine pixelunveränderte LED-Map.

## Anforderungen an Capture und Playback

Benötigt werden gleichzeitig **ein Capturekanal und zwei voneinander unabhängige Playbackkanäle**, alle für den vereinbarten UHD50-Standard. Es ist noch kein konkretes I/O-Produkt ausgewählt oder als kompatibel nachgewiesen.

Zwei zulässige Aufbauvarianten zur Prüfung:

1. Native SDI-Capture-/Playback-Geräte mit macOS-/Apple-Silicon-Treiber und Arena-Unterstützung. Bei Mehrkanalgeräten exakten Portmodus, gleichzeitig nutzbare UHD50-Kanäle und Vollduplex prüfen. Zwei Buchsen bedeuten nicht automatisch zwei unabhängige UHD-Kanäle.
2. Separates UHD50-Capture plus zwei erweiterte physische Display-Ausgänge, jeweils über einen geeigneten HDMI-/DisplayPort-zu-12G-SDI-Wandler zurück zum ATEM. EDID, tatsächlich ausgehandelte 50 Hz, Farbraum und unabhängige Ausgabeflächen testen.

Arena unterstützt laut Hersteller Playback-Karten bestimmter Hersteller; Capture und Playback hängen vom konkreten Gerät ab. [Screens](https://resolume.com/support/screens) und [Live Inputs](https://resolume.com/support/live-inputs) sind die Grundlage, keine Bestätigung eines bestimmten Gerätemodells. Ein USB-C-Anschluss ist allein kein Nachweis für Thunderbolt-Bandbreite oder UHD50-I/O. Für die endgültige Auswahl Herstellerdaten des konkreten Geräts und des Treibers prüfen.

Capture, beide Ausgänge und Content-SSD unter gleichzeitiger Last betreiben. Controller-/Busbelegung, Kabel und Netzteile beschriften; Geräte möglichst an geeignete unabhängige Ressourcen verteilen. Keine Zusicherung von zwei UHD50-Ausgängen allein aus RAM- oder Chipbezeichnung ableiten. macOS-Ausgänge als erweiterte Displays, ohne Spiegelung, konfigurieren. Arena-UI bleibt auf dem internen Display.

## Bildstandard, Farbe und Pixeltransport

Geplanter gemeinsamer Standard: **2160p50, SDR Rec.709**. Video-/Full-Range-Zuordnung an Capture, Display-/SDI-Konverter, ATEM und LED-Prozessoren anhand PLUGE/Graustufen abstimmen. 50p mit 50p vergleichen; 25p, 50i, 59,94p und 60p nicht als gleichwertig behandeln. Blackmagic beschreibt ATEM-SDI mit 10-bit 4:2:2; daraus folgt keine garantierte 10-bit-End-to-End-Verarbeitung durch jeden Resolume-/Displaypfad.

Zwei UHD-Signale enthalten die in [SHOW_ARCHITECTURE.md](SHOW_ARCHITECTURE.md) definierten Ausschnitte:

| Bus | UHD-Ausgaberechteck | LED-Prozessor liest |
|---|---|---|
| Main | x=576, y=312, w=2688, h=1536 | genau dieses Rechteck auf 2688 × 1536 |
| IMAG | x=1408, y=312, w=1024, h=1536 | beide Prozessoren dasselbe Rechteck auf 1024 × 1536 |

ATEM-Wallpfade sollen ohne DVE/Zoom/ungewollte Skalierung arbeiten. Die 1:1-Map muss mit Pixelraster, Randlinien und Koordinatenbild durch die vollständige Kette verifiziert werden. Falls die LED-Technik Vollbildskalierung statt Crop erwartet, wird zuerst der Mappingvertrag geändert; keine zufällige doppelte Skalierung. IMAG-Prozessoren auf gleiche Scaling-/Latency-Modi und Bildorientierung setzen.

## Referenz und Latenz

Referenzsignal nur an Geräten verwenden, die es tatsächlich unterstützen. ATEM-Input-Resync kann asynchrone Returns aufnehmen; der Laptop wird dadurch nicht automatisch genlockt. Playback-Referenzquelle ist hardwareabhängig. Laufzeit entsteht durch Kamera, ATEM, Capture, Verarbeitung, Playback und LED-Prozessor.

Keine feste IMAG-Latenz versprechen. Bei 50 Hz entspricht ein Frame 20 ms. Vor Showbeginn Glas-zu-Glas-Latenz mit sichtbarem Timer/Flash und geeignetem Messverfahren erfassen, links/rechts vergleichen und mit der Bildregie bewerten. Ziel ist der kürzeste stabile Pfad; Akzeptanzgrenze vor Ort festlegen. Bildverzögerung zur Angleichung langsamerer Wege kann nicht bereits vorhandene Verzögerung verringern. Bei unzureichender Latenz IMAG direkt aus dem ATEM senden und kreative Resolume-Verarbeitung aus dem IMAG-Pfad nehmen.

## Audio, Steuerung und Betrieb

PA-/Broadcast-Audio bleibt im vorgesehenen Audioweg. Resolume-Content-Audio wird im späteren Build bewusst stummgeschaltet oder mit ausdrücklich vereinbartem Routing geführt. Für FFT einen dedizierten, geprüften Audioeingang vorsehen; aktuell gibt es keinen Nachweis über ein solches Signal. Embedded Capture-Audio ist nicht als verfügbarer FFT-Eingang zugesichert.

REST läuft aktuell nur auf **127.0.0.1:8080**. Companion auf demselben Mac kann diese Adresse verwenden. Ein externer Companion-Rechner benötigt eine später manuell angepasste Listen-Adresse und eine feste, geprüfte Erreichbarkeit im Show-Steuernetz. Keine Änderung wurde vorgenommen. Die [Webserver-Einstellungen](https://resolume.com/support/en/restapi) erlauben die Adress-/Portwahl. Die LAN-Freigabe wird auf das benötigte Steuernetz begrenzt; Gastnetz und Internet sind kein geplanter Steuerweg.

Netzteilbetrieb, deaktivierte automatische Schlaf-/Bildschirmaktionen, kontrollierte Updates, lokale freigegebene Medien und geprüftes Ersatzkabelset gehören zur späteren Betriebsfreigabe. Ein externer Fallback muss ohne laufenden Laptop und ohne Companion bedienbar sein. ATEM-Still oder unabhängiger Zuspieler sowie direkter Kameraweg werden vorab vorbereitet; noch nicht eingerichtet.

## BUNT.-Übergabe und Rücknahme

Vorab verbindlich klären: ein oder zwei Bildfeeds, Ausgangsformat, Main-/IMAG-Pixelmap, Signalstecker/Wandler, Betreibende der Bildregie und Rücknahme-Cue. BUNT.-Quelle zuerst auf Preview prüfen, dann Main und beide IMAG-Ziele extern nach gemeinsamem Cue umschalten. Gleichzeitigkeit getrennter AUX-Schaltungen nicht ungeprüft zusichern. Falls erforderlich, einen vor Ort getesteten ATEM-Ablauf verwenden; keine ATEM-Steuerbefehle über den Arena MCP erfinden.

Während BUNT. bleiben die Resolume-Returns kontrollierbar, aber von den Walls abgewählt. Für die Rücknahme beide Returns und Fallback zuerst prüfen. Ein Resolume-Absturz darf die BUNT.-Signalführung nicht unterbrechen.
