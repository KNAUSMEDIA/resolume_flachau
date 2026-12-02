# Implementierungs- und Abnahmeplan

Stand 30.11.2026. **Dieser Plan ist noch nicht ausgeführt.** Der aktuelle Auftrag autorisiert nur die lesende Prüfung und sechs neue Dokumentationsdateien. Keine Composition-Struktur, Parameter, Clips, Deckauswahl, Outputs, Preferences oder Steuerungszuordnungen wurden von uns verändert.

## 1. Arbeitsstand sichern und Voraussetzungen schließen

Nach Beauftragung eines Builds zuerst `composition:get` mit `verbose:true`, `group:list`, `deck:list`, `file:loaded`, `diagnose:get` erneut lesen. Der Ausgangsname hat sich während des Audits extern geändert; daher nicht blind auf alte Indizes aufbauen. Die inaktiven Decks erst in einem vereinbarten Vorbereitungsfenster auswählen und lesen, nicht im laufenden Showbetrieb.

Vor dem ersten Umbau eine separat benannte Arbeitskopie speichern. Der installierte MCP verlangt für `composition:save_as` eine ausdrückliche Bestätigung und exponiert das Argument `are_you_absolutely_sure_user_confirmed` als String. Die allgemeine Serverinstruktion erwähnt dagegen `confirmed:true`; maßgeblich ist das bei Ausführung geladene tatsächliche Schema. Aktuell wurde keine Bestätigung gesetzt und nichts gespeichert. Kein `new`, `open`, Löschen oder Überschreiben als impliziter Vorbereitungsschritt.

Noch zu erfassen: I/O-Gerätemodelle und Treiber, drei simultane UHD50-Kanäle, ATEM-Portfreigaben, LED-Prozessor-Pixelmap, BUNT.-Zulieferung, Audio-/Tempoquelle, Companion-Version und Rechnerstandort. Benötigte manuelle Schritte sind getrennte Aufgaben der Arena-/ATEM-Operatoren; sie sind kein versprochener MCP-Funktionsumfang.

**Abnahme:** gelesener Ausgangsstand dokumentiert; eindeutig benannte Arbeitskopie nach Freigabe vorhanden; bestehende Composition bleibt rekonstruierbar.

## 2. Zwei Bildbusse und feste Rollen anlegen

`group:create` für `Content` und `Imag`; automatisch erzeugte erste Layers verwenden. Weitere Rollen aus [SHOW_ARCHITECTURE.md](SHOW_ARCHITECTURE.md) mit `layer:create`, `layer:rename`, `layer:group` ergänzen. Vorhandene Layers erst nach Bestandsklärung zuordnen, keine pauschale Bereinigung. Keine Groups verschachteln.

Die gelieferten Group-/Layer-IDs sofort zurücklesen. `parameter:get` für Opacity, Blend, Bypass, Solo und `ignorecolumntrigger`, anschließend gezielte `parameter:set`-Aufrufe. Content/Imag besitzen unabhängige Trigger und Look-Ketten; Kameralayer ohne Beat Snap/Autopilot. Die tatsächlichen Choice-Namen werden aus den Optionen übernommen, keine geratenen Zahlenwerte.

Nach jeder Änderungswelle einmal `composition:get`, `diagnose:get` und `monitor:layers` bzw. `monitor:snapshot`. Die unabhängigen Operationen über `batch` bündeln; Ergebnis jeder Operation prüfen. Batch ist sequenziell und kein atomarer Undo-Block. Parameteränderungen sind laut Server nicht per Undo rückgängig zu machen; Ausgangswerte vorher erfassen.

**Abnahme:** zwei getrennte Groups, eindeutige Rollen, absichtlich gesetzte Opacities/Blends, keine unbeabsichtigte Abhängigkeit vom Composition-Crossfader.

## 3. Physische Ausgänge und Mapping manuell einrichten

In Arena Advanced Output zwei Screens `Main UHD50` und `Imag UHD50` anlegen; je einen physischen Playback-/Displayausgang zuweisen. Pro Screen Slice-Input auf die zugehörige Group setzen. Rechtecke nach Architekturplan mit der LED-Technik abstimmen. An beiden ATEM-Returns 2160p50 messen und eindeutige Testbilder nutzen.

Dieser Schritt hat **keinen belegten MCP-/REST-Schreibweg**. Keine erfundenen `/outputs`, `/screens` oder `/slices`-Endpoints. Output-Preset separat manuell sichern und mit Composition/Medien als späteres Showpaket dokumentieren; Output-Setup ist laut Hersteller von der Composition getrennt.

**Abnahme:** Main-Testbild nur auf Main, IMAG-Testbild identisch links/rechts; Raster und Randpixel korrekt; keine Verzerrung; tatsächliches Verhalten von Group-Fader/Bypass/Solo an beiden physischen Ausgängen geprüft. Composition-Effekte werden im direkten Group-Routing umgangen und dienen nicht als Masterkontrolle.

## 4. Live-Eingang und kamerareinen ATEM-Pfad prüfen

ATEM-M/E und AUX wie in [HARDWARE_SETUP.md](HARDWARE_SETUP.md) manuell vorbereiten. Geeignetes Capture-Gerät anschließen, Treiber-/Formatprüfung durchführen, danach `catalog:sources` bzw. GET `/sources` erneut lesen. Erst den tatsächlich neu enumerierten Capture-Namen bzw. seine Source-ID verwenden. Die heutige Liste enthält keinen ATEM-Eingang; kein fiktiver Name `ATEM Camera` wird geladen.

Capture mit `clip:open` auf `Imag Live` laden und tatsächliche Clip-/Source-Parameter lesen. Zunächst Clean ohne kreative Effekte testen. Bei Ausfall Live explizit ejecten oder nach validiertem Ablauf ausblenden und Fallback zeigen; ein schwarzer/stehender Capture-Frame wird nicht automatisch als Fehler erkannt. MCP bietet hier keinen nachgewiesenen Signal-Loss-Autofallback.

Parallelverwendung derselben Kamera auf Main ist ein eigener Test: zweite Source-Referenz bzw. `Video Router` nur mit real angebotener Input-Auswahl prüfen. Ressourcenfreigabe und Pre-/Post-Fader testen. Ohne bestandenen Test bleibt Main mit Content unabhängig, Live Camera Remix auf IMAG bleibt verfügbar.

**Abnahme:** Capture und zwei Returns gleichzeitig stabil; Kameramix enthält keine Resolume-Rückwege; Disconnect/Reconnect und Capture-Neustart getestet; Latenz und Portrait-Crop von Bildregie akzeptiert. Externer Direkt-Kamera-Fallback bleibt verfügbar.

## 5. Content, Generatoren und Looks aufbauen

Zuerst freigegebene Medienliste über `file:browse`/`file:info` prüfen; Codec-/DXV-Entscheidungen anhand des tatsächlichen Materials und `catalog:codecs`. Keine angenommenen Dateipfade. Fallback-Still/Loop lokal und in jedem Performance-Deck laden.

Vor Visual-Erstellung `technique:content_creation` und `technique:compositing` lesen. Mit einer Source und einem Look beginnen. Beispielnamen aus dem aktuellen Katalog: Shaper, Lines, Rings, Metaballs, Abstract Field, Gradient. Sources mit `clip:open`, Prozessoren mit `effect:add`. Pro Look realen Parameterumfang über `catalog`/`clip:get`/`effect:get` lesen, Farben und Intensitäten setzen und visuell prüfen. Nach Clip-Effektänderungen `clip:thumbnail_update`.

Die Clean-/Mono-/Echo-/Prism-/Glitch-/Freeze-Rezepte aus der Architektur als konkrete Ketten anlegen. Bypasswerte explizit setzen; kein Toggle für definierte Companion-Zustände. Mit `effect:copy`, `clip:copy` und bei Bedarf Duplikaten vervielfältigen. Preset-Namen aus den JSON-Katalogen werden nicht als automatisierbare Befehle behandelt.

**Abnahme:** jeder Look hat dokumentierten neutralen Rückweg; Clean kann ohne Deckwechsel erreicht werden; beide Ausgänge bleiben unabhängig. Kritische Audio-/Depth-/Partikel- oder Feedback-Funktionen bleiben bis zur Einzelprüfung außerhalb der Standardshowszenen.

## 6. BPM und Audio gezielt anbinden

Tempohoheit festlegen. Dateiloops passend zur Musik auf `BPM Sync`; geeignete Range-Parameter auf `bpm_sync` mit begrenzter Amplitude und 4/8/16 Beats setzen. Quelleninterne Bewegung separat prüfen. Live-Kamera nicht als File-Transport synchronisieren.

Beispiel eines **späteren** verfügbaren MCP-Aufrufs, wobei die Parameter-ID erst nach dem Aufbau ermittelt wird:

```json
{"action":"set_animation","id":123456789,"phase_source":"bpm_sync","duration":4,"duration_type":"B"}
```

`123456789` ist ein Platzhalter und darf nicht ausgeführt werden. IDs, In-/Out-Ranges und Playmode werden vorher gelesen. Externes FFT nur nach geprüftem Audio-Input, anschließend Animation mit `parameter:get_animation` kontrollieren. Link-/DJ-Anbindungen werden nicht als automatisch konfigurierbar vorausgesetzt.

**Abnahme:** Beat-Ausrichtung hör-/sichtbar geprüft, Tempoänderung im vorgesehenen Bereich stabil, Clean/Fallback unabhängig von BPM und fehlendem Audio. `transport:stop` ist kein FX-Reset: es stoppt/ejectet Content und ist kein normaler Showknopf.

## 7. Decks und Szenen organisieren

Nach Inhaltsprüfung Performance-Decks `Friday Live`, `Saturday Visuals`, `Utility` vorbereiten. `deck:create`/`rename`/`duplicate` sind verfügbar; Auswahl nur im Vorbereitungsfenster. Layer-/Group-Struktur bleibt deckübergreifend, Clip-Sätze wechseln. Kein nahtloser Deckwechsel wird zugesichert.

Group-Columns beispielsweise `Warm Up`, `Clean`, `Build`, `Peak`, `Cooldown`, `Fallback`, `Black` anlegen. Zusammensetzung pro Group definieren, unabhängige Main-/IMAG-Trigger vorsehen. Kamera-/Fallback-Elemente in jedem Performance-Deck verfügbar halten. `ignorecolumntrigger` schützt persistente Layers nur gegenüber den entsprechend getesteten Spaltentriggern; explizite Notfallaktionen müssen diese Layers trotzdem gezielt ablösen.

**Abnahme:** Szenenwechsel einer Group beeinflusst die andere nicht; leere Slots erzeugen keinen unerwarteten Eject; Fallback ist ohne Utility-Deckwechsel erreichbar.

## 8. Companion über belegte REST-Verträge anbinden

Companion wurde nicht verbunden oder konfiguriert. Die Version und vorhandenen Module sind offen. Der dokumentierte [Bitfocus Generic-HTTP-Umfang](https://github.com/bitfocus/companion-module-generic-http/blob/master/companion/HELP.md) kann GET/POST/PUT und JSON-Responses verarbeiten. Ein vorhandenes Resolume-Modul kann nach Featureprüfung verwendet werden; dessen Funktionsumfang wird hier nicht vorausgesetzt. Für nicht abgedeckte Funktionen ist die dokumentierte HTTP-Anbindung die konkrete Alternative.

Basis auf demselben Mac: `http://127.0.0.1:8080/api/v1`. Externer Rechner: erst Listen-Adresse in Arena manuell ändern, dann Host-IP statt Loopback verwenden. Keine Preference-Änderung im Audit.

Die folgenden Methoden/Pfade wurden in `/Applications/Resolume Arena/rest/docs/swagger.yaml` geprüft. Schreibende Requests wurden **nicht gesendet**. Platzhalter sind aus dem späteren GET `/composition` aufzulösen.

| Bedienfunktion | Dokumentierter REST-Vertrag | Body / Hinweise |
|---|---|---|
| API-Health | GET `/product` | 200 und erwartetes Produkt prüfen |
| Showzustand / ID-Ermittlung | GET `/composition` | aktive Deck-ID, Groups, Layers, Clips und Parameter erfassen |
| Parameterstatus | GET `/parameter/by-id/{parameter-id}` | tatsächlichen Wert lesen |
| Expliziten Wert setzen | PUT `/parameter/by-id/{parameter-id}` | `application/json`, z. B. `{"value":0.5}` für einen gelesenen Range-Parameter |
| FX Clean / FX Ein | gleicher Parameter-PUT für gelesenen Bypass-Parameter | `{"value":true}` / `{"value":false}`; alle betroffenen Animationen passend behandeln |
| Main-/IMAG-Szene | POST `/composition/layergroups/{layergroup-index}/columns/{column-index}/connect` | ohne Body erzeugt laut Schema kurzen Klick; Index vorher validieren |
| Einzelclip / Fallback | POST `/composition/clips/by-id/{clip-id}/connect` | Press-/Release-Semantik laut Schema beachten |
| BPM | PUT `/parameter/by-id/{parameter-id}` | gelesene Tempo-ID; `{"value":128}` nur bei vereinbarter Tempohoheit |
| Tap / Resync | POST `/parameter/by-id/{parameter-id}/trigger` | gelesene Event-ID verwenden |
| Parameteranimation lesen | GET `/parameter/by-id/{parameter-id}/phase-source` | Treiber und Unterparameter-IDs |

Companion-Seiten: `Show`, `Content`, `Imag`, `FX`, `Tempo`, `Utility`. Normale Bedienelemente: Main-/IMAG-Szenen, Clean, einzeln freigegebene Looks, Freeze On/Off, BPM/Tap, pro Bus Fallback. Clean ist eine definierte Folge expliziter Bypass-/Werte- und gegebenenfalls Animationstreiber-Änderungen, kein Toggle. Release- und Neutralwerte für Freeze/Glitch dokumentieren. Keine Delete-/Clear-/Save-/Deckwechsel-Buttons auf der normalen Showseite.

Feedback basiert auf gelesenen Werten, nicht auf dem zuletzt gesendeten Button. Clip-Connected-Zustand, aktive Deck-ID und Effektbypass zurücklesen; HTTP-Fehler oder falsche Composition/Deck-ID sichtbar machen. Polling z. B. mit zunächst 1–2 Hz im Integrationstest; umfangreiche Composition-Abfragen nicht unnötig häufig senden. Bei 404 oder ID-Mismatch Schreibaktionen sperren und Mapping neu prüfen, nicht auf den zuletzt gewählten UI-Clip ausweichen. Ein erfolgreicher Triggerrequest beweist wegen Beat Snap/Transition noch kein sichtbares Bild.

Indizes sind 1-basiert und ändern sich bei Strukturänderungen. Clip-/Layer-/Group-/Parameter-IDs bevorzugen, wo der Endpoint sie unterstützt; für Group-Columns Indexzuordnung nach Laden validieren. IDs sind kein allgemeiner Vertrag für neu gebaute oder duplizierte Compositions. Ein späterer Showexport benötigt eine eigene Zuordnung plus erwartete Namen/Deck-ID.

ATEM-Notfall und BUNT. bleiben externe manuelle Abläufe. Companion-ATEM-Steuerung ist hier nicht als implementierte Funktion geplant, da im Audit keine entsprechende Schnittstelle geprüft wurde. Der Notfallweg muss ohne Companion funktionieren.

**Abnahme:** Buttons und Feedback am tatsächlichen Ausgang getestet; wiederholtes Drücken hat definiertes Verhalten; Disconnect/Reconnect, API-Neustart und falsches Deck führen nicht zu unkontrollierten Schreibzugriffen.

## 9. Lasttest, Störungen und Showfreigabe

| Prüfung | Nachweis / Bestehenskriterium |
|---|---|
| Zwei Bildbusse | Main/IMAG mit unterschiedlichen Testbildern, unabhängig trigger-/schaltbar |
| Pixelmap | Ränder, Raster und Nummern kommen ohne unerwartete Skalierung an |
| UHD50 | Capture, beide Returns und ATEM-Lock entsprechen dem Format |
| Kamera | brauchbarer Crop, echte Bewegungsprüfung, dokumentierte Glas-zu-Glas-Latenz |
| IMAG-Duplikation | links/rechts gleicher Inhalt, Orientierung und akzeptierte zeitliche Gleichheit |
| Worst-Case-Last | mindestens 60 Minuten mit Capture, zwei Returns, vorgesehenen Loops/FX, Audio und Companion |
| Leistungsreserve | stabile 50-fps-Renderleistung im vorgesehenen Maximalzustand; keine sichtbaren Aussetzer; gemessene Werte und Grenzlook dokumentieren |
| Captureverlust | Fallback manuell erreichbar; Reconnect kontrolliert; kein Rückkopplungspfad |
| Steuerungsverlust | Bildbetrieb und externe Notfallbedienung bleiben verfügbar |
| Resolume-/Rechnerausfall | ATEM zeigt unabhängiges Still/Zuspielung bzw. direkte Kamera |
| BUNT. | Übernahme und Rücknahme beider Wallbusse vor Ort geprobt |

MCP-Snapshot dient nur der Grobprüfung: 200 × 112 Pixel; `inspect` zeigt einen kleinen nativen Ausschnitt. `motion` ersetzt keine verlässliche Echtzeitprüfung von Transitions, Autopilot, 50-fps-Stabilität oder Glas-zu-Glas-Latenz. Diese Nachweise erfolgen am Output mit Operator und Messung.

Bei Lastproblemen zuerst teure Effekte reduzieren, Medien optimieren, ungenutzte Ebenen entfernen/deaktivieren und I/O-Bandbreite prüfen. Eine Reduktion auf HD ist eine separate Format-/Qualitätsentscheidung: 2688 Pixel breite Main-Inhalte lassen sich darüber nicht 1:1 transportieren. Keine unbemerkte Änderung des vereinbarten UHD50-Standards.

## 10. Übergabe als wiederverwendbare Show

Nach bestandener Abnahme und ausdrücklicher Speicherfreigabe: neue eindeutig benannte `.avc`-Version, separat manuell gesichertes Advanced-Output-Preset, freigegebene Medien mit relativer Paketstruktur/rekonstruierbaren Pfaden, Effektparameterliste und Companion-Konfiguration mitsamt ID-Zuordnung zusammenführen. Speichern/Exportieren ist aktuell nicht ausgeführt.

Ein Kaltstarttest prüft Gerätezuweisung, aktive Decks, Contentpfade, API-Erreichbarkeit, Capture, beide Outputs, Clean und externen Fallback. Pro Show eine kurze Start-/Endkontrolle und verantwortliche Person für ATEM-/BUNT.-Übergabe dokumentieren. Die sechs hier erzeugten Dateien sind das technische Ausgangspaket; sie enthalten noch keine betriebsfertige Arena-Show.
