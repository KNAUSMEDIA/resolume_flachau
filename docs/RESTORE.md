# Einrichtung und Wiederherstellung

## Arena

1. Arena installieren und [Flachau_2026.avc](../resolume/Flachau_2026.avc) öffnen. Der gespeicherte Stand enthält die zwölf globalen Strobe-Effekte.
2. Künstlerdateien lokal bereitstellen und fehlende Medien neu verknüpfen. Die Dateien werden nicht über GitHub verteilt. Medienpfade in `controller/SHOW_MANIFEST.json` müssen zur Composition passen.
3. Das gespeicherte [Advanced-Output-Preset](../resolume/Flachau_2026_AdvancedOutput.xml) bei Bedarf importieren. Ausgabegeräte, Monitor-IDs und tatsächliche ATEM-Anschlüsse vor Ort zuweisen und prüfen.
4. REST lokal auf Port 8080 aktivieren. Den vorhandenen offiziellen Resolume-MCP-Server verwenden, wenn weitere Änderungen darüber erfolgen sollen.
5. Den gemischten ATEM-Capture auf Imag Input konfigurieren und starten. Kamera-Looks nutzen diesen Eingang. Soundkarte und Audiokanäle in Arena einstellen.

Die gespeicherte Composition enthält rechnerabhängige Medienreferenzen. Objekt-IDs sind Teil dieser Showzuordnung. Eine neu aufgebaute oder stark veränderte Composition benötigt ein aktualisiertes Manifest und eine passende `STROBES.json`.

## Companion

Die [Einzelseiten](../companion/pages/) auf die zugehörigen Zielseiten **100–112** importieren und die beiden Resolume-Verbindungen passend zuordnen. Dadurch lassen sich andere vorhandene Seiten und Verbindungen erhalten. Die Standard-Verbindung `arena` nutzt Arena REST auf 8080; `km_show` sendet lokale Befehle auf UDP 17301.

Alternativ ist [Flachau_SHOW_ONLY.companionconfig](../companion/Flachau_SHOW_ONLY.companionconfig) ein vollständiges bereinigtes Profil für eine neue Companion-Instanz. **Ein vollständiger Import ersetzt die dortige Konfiguration.** Die Seiten 1–99 sind darin leer; PTZ-Verbindungen und physische Geräte-Seriennummern wurden entfernt. Das XL nach dem Import auswählen und für die Showseiten 100–112 konfigurieren. Der XL-Emulator bleibt enthalten.

Arena-Verbindungen verwenden das bereits installierte Modul `resolume-arena`; geprüft wurde 3.13.0-beta.4. Companion 5.1.3 und das neue Exportformat 12 wurden bei der Erstellung verwendet.

## Controller

Node.js 26 verwenden. Im Repository sind keine zusätzlichen npm-Abhängigkeiten nötig.

```sh
npm run check
npm test
npm start
```

Vor `npm start` müssen Arena und Companion laufen. Der Controller benötigt `SHOW_MANIFEST.json` und `STROBES.json` im selben Verzeichnis wie `bridge.mjs`. Er bindet UDP 17301 und HTTP 17302 ausschließlich an localhost.

Auf dem bisherigen Show-Mac läuft bereits der Benutzer-LaunchAgent `at.knausmedia.flachau.companion-xl`. Seine Laufzeitdateien liegen unter `~/Library/Application Support/KnausMedia/CompanionXL-2026-12-01`. Ein Git-Pull verändert diesen laufenden Dienst nicht automatisch. Vor einer Aktualisierung die laufende Instanz geordnet beenden, den geprüften Controller samt beiden JSON-Konfigurationen bereitstellen und den Dienst neu starten. Keine zweite Instanz parallel starten.

## Funktionsprüfung vor der Show

- Main-Clip bei ausgewähltem IMAG-Layer starten und Bild im richtigen Ausgang prüfen.
- Kamera-Look einschalten, Content wechseln und Kamera separat ausschalten.
- Notfallmeldung nur auf IMAG prüfen.
- Main-Strobe halten und loslassen. IMAG-Strobe bei normalem Live-Bild prüfen; bei laufender Notfallmeldung muss er gesperrt bleiben.
- Beide Ausgänge am ATEM sowie die gemeinsame Darstellung auf beiden IMAG-Walls prüfen.

Die eingecheckten Testprotokolle dokumentieren die ursprüngliche Abnahme auf dem Show-Mac. Sie ersetzen keine Prüfung mit den tatsächlich angeschlossenen Capture- und Ausgabegeräten.
