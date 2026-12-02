# Knaus Media – Resolume Arena Showumgebung

Technischer Statusbericht und Planungsstand vom **30.11.2026, 16:46:41 Europe/Vienna**. Status: Bestandsaufnahme abgeschlossen, Show noch nicht implementiert. Veranstaltungsdatum wurde nicht angegeben; Freitag und Samstag sind Showphasen, keine zugeordneten Kalenderdaten.

## Ergebnis der ausschließlich lesenden Prüfung

| Prüfpunkt | Verifizierter Befund |
|---|---|
| Offizieller Arena MCP Server | Verbunden; `status:get` meldet `v7.29.0-rev33052` |
| Laufende Arena-Version | Arena **7.29.0**, Revision **33052**, durch MCP und REST bestätigt |
| Installierte App | `/Applications/Resolume Arena/Arena.app`, Info.plist: `7.29.0.33052` |
| Mitgelieferter MCP | `/Applications/Resolume Arena/mcp/resolume_arena_mcp_server`; `.mcpb` ebenfalls vorhanden |
| Aktuelle Composition | **Flachau_2026**, 3840 × 2160 px, Framerate-Einstellung 50 fps |
| Transport | Stop; 120 BPM; Speed 1; keine spielenden Clips |
| Video | Composition-Master 1; Video-Opacity 1; Bypass aus; Transform als einziger Composition-Videoeffekt |
| Audio | Composition-Volume 0 dB, Pan 0; 0 dB bedeutet nicht stumm; derzeit keine Clips aktiv |
| Trigger | Own Layer, Normal, Beat Snap None; Composition-Autopilot Off |
| Crossfader | Mitte; MCP normalisiert 0,50, REST-Phase 0 auf −1…1; Verhalten Cut, Kurve Linear |
| Groups | Keine |
| Layers | Drei, siehe Tabelle unten |
| Columns | Neun im aktiven Deck, alle `Column #` |
| Decks | Drei geöffnet, alle `empty`; Deck 1 aktiv |
| Clips im aktiven Deck | 0 belegt / 27 leer; alle drei Layers ohne Content |
| Videoeffekte | **115**: 114 Kategorie Video Effects, 1 Kategorie Wire Effects |
| Audioeffekte | 6, zusätzlich im Effektinventar enthalten |
| Sources | **29**: 27 Kategorie Video Sources und 2 Kategorie Capture Devices |
| Capture | `MacBook Pro-Kamera`, `OBS Virtual Camera`; kein ATEM-/Blackmagic-Capture-Gerät im aktuellen Source-Katalog |
| Composition-Dashboard | Acht unverbundene Dials, durch `composition:dashboard_get` gelesen |
| REST | `http://127.0.0.1:8080/api/v1`, erreichbar; Arena lauscht laut `lsof` auf **127.0.0.1:8080** |
| HTTP-Prüfung | GET `/product`, `/composition`, `/sources`, `/effects`: jeweils **200**, JSON |

Die erste MCP-Abfrage lieferte noch den Namen `Untitled(2)`. Spätere REST- und MCP-Abfragen zeigten `Flachau_2026`, bei gleich gebliebenen Layer-, Deck- und Parameter-IDs. Diese Namensänderung erfolgte außerhalb unserer Zugriffe. Die Bestandsaufnahme ist eine Folge zeitlich versetzter Lesungen und kein atomarer Snapshot.

Die 50 fps sind ein eingestellter Wert, keine gemessene Renderleistung. Der Name der Composition belegt weder Speicherpfad noch gespeicherten Zustand. Die beiden inaktiven Decks wurden nicht ausgewählt: Ihr Inhalt ist deshalb **nicht geprüft**. Ihr Name `empty` beweist keine leeren Clip-Slots.

### Vorhandene Layers, unten nach oben

| Index | API-Name / UI | ID | Video-Opacity | Blend | Zustand |
|---|---|---|---|---|---|
| 1 | `Layer #` / Layer 1 | 1796053320325 | 1,00 | Add | 9 leere Slots, Transform, kein Bypass/Solo |
| 2 | `Layer #` / Layer 2 | 1796053320465 | 0,50 | Add | 9 leere Slots, Transform, kein Bypass/Solo |
| 3 | `Layer #` / Layer 3 | 1796053320605 | 0,50 | Add | 9 leere Slots, Transform, kein Bypass/Solo |

Layer-Master jeweils 1. Die 0,50-Opacities sind ein relevanter Ausgangswert für einen späteren Build und wurden nicht geändert. `diagnose:get` meldet erwartungsgemäß „No clips are playing“ und drei leere Layers; dies ist hier der Ausgangszustand, kein nachgewiesener technischer Defekt.

### Decks

| Index | Name | ID | Status / Prüftiefe |
|---|---|---|---|
| 1 | empty | 1796053320252 | geöffnet, aktiv, Slots gelesen |
| 2 | empty | 1796053320258 | geöffnet, inaktiv, Slots nicht geprüft |
| 3 | empty | 1796053320264 | geöffnet, inaktiv, Slots nicht geprüft |

## Dateien

- [SHOW_ARCHITECTURE.md](SHOW_ARCHITECTURE.md): Groups, Layers, Showbetrieb, Effektrezepte, BPM und Pixelmaps.
- [HARDWARE_SETUP.md](HARDWARE_SETUP.md): UHD50-Signalfluss, I/O-Anforderungen, ATEM-Routing, Messungen.
- [AVAILABLE_EFFECTS.json](AVAILABLE_EFFECTS.json): vollständiger REST-Effektkatalog mit Namen, IDs, Kategorien, Beschreibungen und gelieferten Preset-Metadaten.
- [AVAILABLE_SOURCES.json](AVAILABLE_SOURCES.json): vollständiger REST-Source-Katalog, Capture-Abgrenzung und Einordnung der generativen/Utility-Sources.
- [BUILD_PLAN.md](BUILD_PLAN.md): konkrete Umsetzungsschritte, verfügbare Befehle, Companion-Verträge und Abnahme.

Die JSON-Dateien enthalten einen unveränderten Katalog unter `raw_api_response` und separat gekennzeichnete Planungsmetadaten. Katalogverfügbarkeit bedeutet weder getestete Funktion noch garantierte Echtzeitleistung. Parameterbereiche einzelner Instanzen müssen beim späteren Aufbau gelesen werden.

## Verfügbarer MCP-Funktionsumfang

22 Tools sind vom installierten Server exponiert. Lesende Abfragen wurden benutzt; die folgenden Schreibfunktionen sind ausschließlich für einen späteren, separat beauftragten Build dokumentiert.

| Tool | Exponierte Actions / Funktion |
|---|---|
| status | get, instructions |
| batch | operations mit Tool und arguments; sequenziell, keine zugesicherte Transaktion/Rollback |
| composition | get, list, open, save, save_as, new, undo, redo, grow, eject, playing, diff, dashboard_get |
| group | get, list, create, delete, duplicate, rename, eject, clear, bypass, solo, dashboard_get |
| layer | get, list, create, delete, duplicate, move, rename, group, ungroup, eject, clear_clips, clear, bypass, solo, select, dashboard_get |
| column | get, list, trigger, eject, clear, create, delete, duplicate, copy, move, swap, rename, select; auch auf Group beschränkbar |
| deck | get, list, create, delete, rename, select, duplicate, eject, clear, open |
| clip | open, get, list, trigger, eject, select, rename, copy, move, swap, merge, clear, clear_track, set_size, find, thumbnail, thumbnail_upload, thumbnail_delete, thumbnail_update, dashboard_get, get_transport, set_transport |
| effect | add, get, list, move, remove, rename, bypass, clear, copy; Video/Audio, Clip/Layer/Group/Composition |
| parameter | get, set, reset, get_animation, set_animation; auch über Parameter-ID |
| transform | get, set, reset; Position, Skalierung und Rotation auf Clip/Layer/Group/Composition |
| transport | get, set, play, pause, stop, resync |
| transition | get, set, list, options |
| autopilot | get, set, list |
| crossfader | get, set; Live-Fader nur auf ausdrücklichen Auftrag verändern |
| color_code | get, set, list |
| file | browse, info, loaded |
| monitor | snapshot, inspect, motion, diff, layers, list |
| diagnose | get |
| catalog | effects, sources, blendmodes, codecs, autopilot, monitoring, parameters, animation, palettes, product, transitions, trigger_pipeline, gui, audio, dashboard, transport |
| technique | Lesende technische Referenz zu Aufbau, Compositing, Timing, Effects und Monitoring |
| style | Lesender Wissensabruf; keine Composition-Steueroperation |

### Grenzen und versionsabhängige Unterschiede

- **Adressierung und Einheiten:** Objektindizes sind 1-basiert, Choice-Indizes 0-basiert; Optionen bevorzugt per gelesenem Namen setzen. `transform:scale` verwendet Prozent: 100 ist volle Größe, 1 ist 1 %. Positionen sind relativ zur Bildmitte. Der letzte Video-Transform ist permanent und kann nicht entfernt werden.
- **Zustandsänderung und Monitoring:** Select/Trigger können asynchron wirken; Batch ist kein garantierter atomarer Ablauf. Parameteränderungen sind laut Server nicht per Undo rückgängig zu machen. Ein MCP-Snapshot mit 200 × 112 Pixeln belegt weder echte Output-Pixelmap noch Laufzeit oder Frameratestabilität.
- **Advanced Output:** kein Tool und kein passender Endpoint in der mitinstallierten REST-Spezifikation zum Erzeugen/Ändern von Screens, Slices oder deren Gerätezuweisung. Einrichtung, Export und Wiederladen des Output-Setups bleiben manuelle Arena-Aufgaben. Zwei physische UHD50-Ausgänge sind noch nicht nachgewiesen.
- **Presets:** gelieferte Preset-Namen/IDs sind Inventarmetadaten. Es gibt keinen für diesen Plan belegten Preset-Apply-/Save-Workflow. Wiederverwendung erfolgt über konkret aufgebaute Effektketten, `effect:copy`, Clip-/Deck-Duplikate und Dokumentation.
- **Mappings:** keine Anlage/Änderung von Keyboard-, MIDI-, DMX- oder OSC-Mappings über diesen Umfang. Companion wird deshalb über dokumentierte HTTP-Requests geplant.
- **Keine belegte Automation** für Cue Points, Parameter-Envelopes, Recording/Rendering oder Hardware-/ATEM-Konfiguration. Diese Funktionen werden nicht als MCP-Features eingeplant.
- **Dashboard-Abweichung zur allgemeinen Online-Dokumentation:** Die Supportseite nennt Dashboard-Zugriff noch als Grenze. Installiert sind aber `dashboard_get` und `parameter:set_animation` mit `phase_source:dashboard`, `dashboard_index:1…8`. Lesen wurde erfolgreich getestet. Schreiben/Verknüpfen ist nur durch Schema belegt und noch nicht getestet; kein Spezialtool zum Erstellen eines Macro-Presets vorausgesetzt.
- **Aktives Deck:** Clips/Dateien sind nur im aktuellen Deck zugänglich. Ein Deckwechsel ist eine Zustandsänderung und wurde nicht vorgenommen. Live-Kamera und Fallback nach jedem späteren Wechsel prüfen.
- **Trigger:** wird eingereiht und kann durch Beat Snap/Transition verzögert sein. `select` und `trigger` sind im Batch nicht synchron bestätigt. Nicht für harte Broadcast-Zeitgarantien verwenden.
- **Identität:** Entity-Indizes sind 1-basiert und ändern sich beim Umbau; Choice-Indizes sind 0-basiert. IDs aus dem aktuellen Zustand lesen und beim Wiederladen validieren. Keine dauerhaft fest verdrahteten Beispiel-IDs für Companion.
- **Effekt-Offset:** Transform ist permanent, häufig Offset 1, aber umsortierbar. Zusätzliche Effekte niemals allein anhand einer angenommenen Offsetnummer adressieren.
- **Undo:** strukturelle Schritte teilweise rückgängig, Parameteränderungen laut Server nicht undo-fähig. Kein Ersatz für eine Showkopie.
- **Speichern:** verlangt eine ausdrückliche Nutzerfreigabe. Das installierte Schema exponiert dafür `are_you_absolutely_sure_user_confirmed` als String; kein angenommenes `confirmed`-Feld verwenden. Hier wurde weder gespeichert noch eine neue Composition geöffnet.
- **Monitoring:** MCP-Snapshots sind 200 × 112 px; für feine Details gibt es einen nativen Ausschnitt. Kein Ersatz für UHD-Signal-, Latenz-, Framerate- oder ATEM-Lock-Messung.

## Prüfmethodik und Nachweis

Verwendet: MCP `status:instructions/get`, `composition:get/dashboard_get`, `group:list`, `deck:list`, `transport:get`, `diagnose:get`, `catalog` für Produkt/Effekte/Sources/Animation, `technique` für Organisation/Timing. Der erste Batch wurde wegen noch nicht quittierter Serverinstruktionen abgewiesen; nach deren Lesen waren alle Abfragen erfolgreich. Keine schreibende Arena-Action wurde aufgerufen.

Zusätzlich ausschließlich HTTP GET auf die vier oben genannten lokalen REST-Ressourcen sowie Lesen von App-Info.plist, gebündelter API-Spezifikation und Listenerstatus. Der direkte Netzwerktest war zunächst durch die Shell-Sandbox blockiert und nach genehmigter Ausführung erfolgreich. Der öffentliche YAML-Download lieferte 403; maßgebliche Schemaprüfung erfolgte daher an der **mitinstallierten** Datei:

`/Applications/Resolume Arena/rest/docs/swagger.yaml`

OpenAPI 3.1.0, API-Info-Version 0.0.1, Base `/api/v1`; diese API-Info-Version ist nicht die Arena-Produktversion. SHA-256: `101477c0b54f61451732e7a4f7174b2f1314a81fbbd3f847c66621bff211b64a`.

Der Projektordner war zu Beginn leer. Die sechs angeforderten Dateien wurden neu angelegt. Kein bestehender Projektinhalt wurde gelöscht oder überschrieben. Änderungen außerhalb unserer Zugriffe während der Prüfung bleiben möglich.

## Offene technische Punkte

MacBook Pro M5 Pro / 64 GB, ATEM Constellation 8K und dessen 2160p50-Produktionsstandard sind Nutzervorgaben. Nicht durch Arena nachgewiesen sind: Capture-/Playback-Hardware, verfügbare UHD50-Kanäle, Treiber und Firmware, physische Verkabelung, ATEM-Portbelegung und aktueller Gerätemodus, LED-Prozessor-Pixelmaps, Latenz sowie Companion-Installation/Version. Die Show ist daher noch nicht betriebsbereit. Der Build kann erst nach Beauftragung beginnen; Hardwareabhängigkeiten sind im Plan als Abnahmepunkte markiert.

## Herstellerquellen

- [Resolume MCP – Möglichkeiten und Grenzen](https://resolume.com/support/en/mcp-servers)
- [REST API und Webserver](https://resolume.com/support/en/restapi), [öffentliche API-Referenz](https://resolume.com/docs/restapi/)
- [Groups und Group-to-Slice-Routing](https://resolume.com/support/en/groups)
- [Advanced Output](https://resolume.com/support/en/advanced-output), [Screens](https://resolume.com/support/screens), [Input Selection](https://resolume.com/support/input-selection)
- [Sources](https://resolume.com/support/en/sources), [Live Inputs](https://resolume.com/support/live-inputs)
- [ATEM Constellation 8K – technische Daten](https://www.blackmagicdesign.com/products/atemconstellation8k/techspecs/W-ABP-08)
- [Bitfocus Generic HTTP – dokumentierte Methoden und Responses](https://github.com/bitfocus/companion-module-generic-http/blob/master/companion/HELP.md)

Online-Referenzen wurden am 30.11.2026 gelesen. Für den geplanten Build hat der tatsächlich installierte Funktionsumfang Vorrang.
