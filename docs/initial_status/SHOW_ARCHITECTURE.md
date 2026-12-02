# Showarchitektur – Knaus Media

Planungsstand 30.11.2026. **Sollzustand; nichts davon wurde in Arena gebaut.** Ausgangslage und belegte Funktionen: [README.md](README.md).

## Zwei unabhängige Bildbusse

Die bestehende UHD-Canvas-Größe **3840 × 2160 bei 50 fps** ist als gemeinsame Renderbasis vorgesehen. Es werden keine 4736 oder 3712 Pixel breiten physischen Sonderformate an den ATEM gesendet. Zwei getrennte 2160p50-Transportbilder führen Main und IMAG. Beide IMAG-Walls erhalten denselben Ausschnitt desselben Transportbildes; sie benötigen keinen dritten Resolume-Ausgang.

```mermaid
flowchart LR
    CAM[Kameras] --> MIX[ATEM kamerareines M/E]
    MIX --> CAP[Capture 2160p50]
    CAP --> IMAG[Group Imag: Live und Remix]
    FILE[Loops und generative Sources] --> CONTENT[Group Content]
    CONTENT --> AO1[Advanced Output: Main UHD50]
    IMAG --> AO2[Advanced Output: Imag UHD50]
    AO1 --> ATEM[ATEM Rückwege und externe Umschaltung]
    AO2 --> ATEM
    ATEM --> MAIN[Main Prozessor 2688 x 1536]
    ATEM --> LEFT[Imag Left 1024 x 1536]
    ATEM --> RIGHT[Imag Right 1024 x 1536]
    BUNT[BUNT. eigene Regie und Zuspielung] --> ATEM
    SAFE[ATEM Fallback / direkte Kamera] --> ATEM
```

Der Source-Mix für Capture darf weder Main- noch IMAG-Rückweg aus Resolume enthalten. BUNT.- und Notfallrouting liegen vollständig außerhalb der Composition.

## Groups und Layers

Zwei nicht verschachtelte Groups, `Content` und `Imag`. Jede ist ein unabhängiger Bildbus und wird als **eigene Group-Quelle** in ihren Advanced-Output-Slice geroutet. Die Gesamtcomposition ist nur Arbeitsvorschau und kein Beleg für die Ausgabeisolation.

Geplante Layers jeweils von unten nach oben:

| Group | Layer | Aufgabe | Grundzustand |
|---|---|---|---|
| Content | Content Fallback | Lokales freigegebenes Still oder sparsamer Solid-Color-Hintergrund | dauerhaft verfügbar, eigener Trigger |
| Content | Content Base | Act-Loops, Logos, Backgrounds | normaler Szenenwechsel |
| Content | Content Generative | Linien, Geometrie, organische und FFT-Visuals | BPM-/Audio-Modulation begrenzt |
| Content | Content Camera Remix | Optional zusätzliche Kamera auf Main | zunächst unbestückt; Input-Sharing/Routing erst prüfen |
| Content | Content Overlay | Titel, freigegebene Alpha-Grafik, Test-/Black-Clip | gezielt triggerbar |
| Imag | Imag Fallback | Still oder neutraler Hintergrund bei Input-Ausfall | unter Live, jederzeit triggerbar |
| Imag | Imag Live | Ein ATEM-Capture-Clip, Clean oder zuschaltbare Remix-Kette | Video-Opacity 1, keine Beat-Snap-Verzögerung |
| Imag | Imag Overlay | dezente Grafik, Test-/Black-Clip | standardmäßig aus |

Damit sind acht Rollen vorgesehen, davon eine optionale Main-Kamerarolle. Der Kamera-Remix ist bereits auf `Imag Live` möglich und setzt keine zweite Capture-Instanz voraus. Bei einer zweiten Main-Kameraverwendung muss zuerst die tatsächliche Wiederverwendung des Gerätes bzw. ein `Video Router` mit passender Input-Option und sauberem Pre-/Post-Fader-Verhalten getestet werden. Kein ungeprüftes Cross-Group-Routing und kein gleichzeitig nutzbarer zweiter Hardwarezugriff werden zugesichert.

Neue Groups erzeugen laut Server bereits einen Layer; diesen für eine Rolle verwenden. Neue Layers starten möglicherweise mit Video-Opacity 0,50 und Blend Add. Solide Basis-/Kameralayers explizit auf passende Opacity und Blend setzen, nach jedem Aufbau lesen. Add/Screen nur bewusst für Inhalte auf Schwarz, Alpha für transparente Overlays. Die beiden Groups werden nicht über den A/B-Crossfader gegeneinander gemischt.

## Pixelmap und UHD-Transport

Vorschlag mit **1:1-Pixeltransport**, bis die LED-Technik eine andere Map vorgibt. Koordinaten sind Pixel ab linker oberer Ecke; Rechtecke werden als x/y/Breite/Höhe beschrieben, nicht als Arena-interne Transform-Koordinaten.

| Signal | Group-Inputrechteck auf 3840 × 2160 | Rechteck im UHD-Ausgang | Empfänger |
|---|---|---|---|
| Main | x=576, y=312, w=2688, h=1536 | x=576, y=312, w=2688, h=1536 | Main LED-Prozessor croppt dieses Fenster |
| Imag | x=1408, y=312, w=1024, h=1536 | x=1408, y=312, w=1024, h=1536 | beide IMAG-Prozessoren croppen dasselbe Fenster |

Außerhalb der Rechtecke Schwarz. Main endet exklusiv bei x=3264/y=1848; IMAG bei x=2432/y=1848. Beide Fenster sind zentriert und bleiben vollständig innerhalb UHD. Sie dürfen dieselben Canvas-Koordinaten verwenden, weil ihre Quellen unterschiedliche Groups sind. Keine gemeinsame Main/IMAG-Sammelcanvas aus dem Composition-Result routen.

Content wird in diesen jeweiligen Arbeitsbereich skaliert/positioniert. Die Transform-Parameter von Arena arbeiten zentriert; obige x/y-Werte beim manuellen Slice-Aufbau korrekt umrechnen. Pixelgenauigkeit mit Testbildern und Messung am LED-Prozessor bestätigen. Das ist ein vereinbarungsbedürftiger Vorschlag, keine gelesene Venue-Konfiguration.

Main hat 7:4, IMAG 2:3. Ein 16:9-Kamerabild darf nicht auf 2:3 verzerrt werden: entweder bewusster Portrait-Crop mit Kameraführung oder vollständiges Bild mit gestalteten Flächen. Bei Crop auf volle 1536 Pixel Höhe wird aus UHD ein 1440 × 2160 Pixel großer Kameraausschnitt verwendet; mittig x=1200…2640 vor Skalierung auf 1024 × 1536. Kamera-Operatoren benötigen diesen Safe-Bereich. Linke/rechte Wall bleiben identisch, ohne automatische Spiegelung. [Resolume Input Selection](https://resolume.com/support/input-selection) beschreibt die Auswahl von Teilflächen.

### Konsequenzen des Group-to-Slice-Routings

Group-Input im Advanced Output umgeht Composition-Effekte und den Group-Blendmodus. Deshalb liegen alle geplanten Looks auf Clip-, Layer- oder Group-Ebene. Eine globale Composition-Farbkorrektur oder ein globaler Composition-Blackout ist für diese Architektur kein zugesicherter Ausgabeschalter. [Herstellerbeschreibung](https://resolume.com/support/en/groups)

Für jede Group werden Opacity-, Bypass- und Solo-Reaktionen am **realen Ausgang** abgenommen. Ein Black-Clip in der obersten Group-Layer muss mit neutralisierten Group-Effekten getestet werden; farbverändernde Effekte können Schwarz verändern. Die unabhängige und belastbare Notfallumschaltung bleibt am ATEM. Group-Fallbacks und Black-Clips ersetzen sie nicht.

Screens, Group-Input-Auswahl, Pixelrechtecke, Physical-Device-Zuweisung und Output-Preset werden **manuell in Arena** eingerichtet. Dafür gibt es im installierten MCP und im geprüften REST-Schema keine Automation. Keine XML-Manipulation als angenommene API-Funktion.

## Wiederverwendbare Looks

Alle unten genannten Effekte sind im gelesenen Katalog enthalten. Reihenfolge bezeichnet ein zu bauendes Rezept, keinen vorhandenen oder automatisch ladbaren Preset. Parameter, IDs und sinnvolle Intensitäten vor Ort je Instanz lesen; Effekte zunächst bypassed hinzufügen.

| Rezept | Ort / Kette | Einsatz |
|---|---|---|
| Camera Clean | Imag Live: Transform, bei Bedarf Levels → Saturation | Gesichter/Farben erhalten; neutraler Standard |
| Camera Mono | Imag Live: Saturation → Levels | Rock oder reduzierte DJ-Phase |
| Camera Echo | Imag Live: Trails, optional Colorize | rhythmische Bewegungsnachbilder |
| Camera Prism | Imag Live: Mirror → Kaleidoscope → Colorize | nur bewusste DJ-Einsätze, Portrait-Crop testen |
| Camera Glitch | Imag Live: Shift RGB → Shift Glitch → Stop Motion | kurze Akzente, definierter Rückweg zu Clean |
| Camera Freeze | Imag Live: Freeze | gezielt gehaltener Moment; Reset über gelesenen Parameter `Frozen solid`, kein bloßes Capture-Speed=0 voraussetzen |
| Content Geometry | Shaper/Rings/Lines, danach Mirror oder Tile → Bloom | BPM-bewegte Formen |
| Content Organic | Abstract Field/Metaballs, danach Colorize → Trails | ruhige bis fließende Looks |
| Content Audio | Spectral Shape oder andere vorhandene Spectral-Source | kontrollierte Audio-Reaktion nach Input-/FFT-Prüfung |

Trails besitzt laut Katalog Feedback 0…1 und die Modi Alpha/Luma/Lighten. Nicht mit ungedämpftem Composition-Feedback kombinieren. `Feedback` als Source ist verfügbar, referenziert aber die Gesamtcomposition: Wegen möglicher Vermischung der Busse gehört es **nicht** in die Basiskonfiguration. Auch `Slice Outline`/`Slice Snake` erst nach manueller Output-Konfiguration testen. KI-/Depth-Effekte, Partikel und `vlc` sind inventarisiert, aber nicht ohne Funktions-/Lasttest für die Show eingeplant.

Wiederverwendung: Effektketten mit `effect:copy` kopieren, Clip-/Deck-Duplikate mit dokumentierten Parametern erzeugen, erwarteten Clean-Zustand festhalten. Kein ungesicherter Effect-/Source-Preset-Aufruf. „Reset FX“ setzt explizite Werte/Bypasszustände und beendet bestehende Animationstreiber; ein bloßer Default-Reset kann einen anderen Zustand liefern.

## BPM, Audio und Live-Steuerung

Content-Loops können mit `clip:set_transport` auf `BPM Sync` gesetzt werden; Effekt-/Source-Range-Parameter über `parameter:set_animation` auf `bpm_sync`. Vorgesehene Perioden: 4/8/16 Beats, begrenzte In-/Out-Ranges. Die konkrete Parameter-ID wird nach Instanziierung gelesen. Das Umstellen eines Source-Clip-Transports synchronisiert nicht automatisch jede interne Source-Animation.

Live-Kamera, Fallback und Notfalltrigger bleiben ohne Beat Snap und ohne Autopilot. Kamera-Effekte dürfen einzelne BPM-Animationen erhalten, der Live-Input selbst wird nicht als Dateiloop behandelt. `external_fft` ist verfügbar; Konfiguration und tatsächlicher Audio-Eingang sind noch nicht geprüft. Audio-Reaktivität bleibt bei fehlendem Input abschaltbar. Capture-Video wird nicht als gesicherter FFT-Audioweg angenommen.

Tempo zunächst per Operator setzen/tappen; Link/ProDJ-Transportoptionen sind keine Bestätigung einer aktiven Verbindung. Eine externe Tempoquelle muss separat in den Preferences eingerichtet und getestet werden. Bei geteiltem Link-Tempo verändert ein BPM-Schreibzugriff gegebenenfalls andere Teilnehmer. Für den Showbetrieb wird die Tempohoheit vorab festgelegt.

Normale Szenen über **Group-Columns** triggern; keine Composition-Column als Standardknopf, da leere Slots andere Layers ejecten können. Persistente Kamera/Overlays erhalten nach Lesen des Parameters `ignorecolumntrigger`. Group-Spalten mit leeren Slots und dieses Ignore-Verhalten gemeinsam testen. Expliziter Kamera-Fallback muss die Live-Layer auch bei gesetztem Ignore ablösen können.

## Decks und Showphasen

Geplante Decks: `Friday Live`, `Saturday Visuals`, `Utility`. Die vorhandenen Decks erst nach Inhaltsprüfung und Beauftragung wiederverwenden oder neue ergänzen. Groups/Layers bilden dieselben Rollen in jedem Deck. Kamera, Fallback und Clean-Reset müssen in jedem Performance-Deck verfügbar sein; ein Utility-Deck allein ist kein während der Show sicher erreichbarer Notfallweg.

| Phase | Main | IMAG | Betrieb |
|---|---|---|---|
| Freitag Schlager | Act-Content, ruhige Grafiken, warme Looks | überwiegend Clean Camera | dezente Eingriffe, kein automatischer Effektwechsel |
| Freitag Rock | Loops, Kontrast, grafische Akzente | Clean, punktuell Mono/Echo | Effekte gezielt und schnell rücksetzbar |
| Samstag DJs | BPM-Visuals, Generatoren, freigegebener Act-Content | Live Camera Remix oder Clean | unabhängige Main-/IMAG-Looks |
| Samstag BUNT. | BUNT.-Feed extern | nach BUNT.-Übergabeplan | ATEM übernimmt; Resolume bleibt extern abgewählt |
| Umbau / Störung | freigegebener lokaler Loop oder externes Still | Kamera direkt oder externes Still | jeweils unabhängig schaltbar |

BUNT. erhält keinen angenommenen Resolume-Deck- oder Autopilot-Trigger. Anzahl und Pixelmap seiner Zulieferungen sowie das gewünschte IMAG-Bild müssen vor der Übergabe abgestimmt werden. Die Umschaltung wird auf beiden ATEM-Wallbussen vorbereitet, auf Preview kontrolliert und von der Bildregie ausgeführt. Rücknahme erst nach Kontrolle beider Resolume-Rückwege.

## Abnahmekriterien der Architektur

Main-Änderung bleibt auf IMAG unsichtbar und umgekehrt. Linke/rechte IMAG-Wall zeigen dasselbe Bild. Kamera-Clean, Remix und Fallback sind ohne Deckwechsel erreichbar. Group-Routing enthält keine fremden Busse. Deckwechsel und FX-Reset haben definierte Ergebnisse. Physischer Blackout, direkter Kamerabypass und BUNT.-Takeover funktionieren auch bei Arena-/Companion-Ausfall. Leistung und Latenz werden am verkabelten Gesamtsystem gemessen; die vorhandene Hardwarevorgabe ersetzt diesen Test nicht.
