# Bedienung der Show

## Companion-Seiten

| Seite | Reiter / Funktion |
|---|---|
| 100 | Störung_Notfall |
| 101 | Friday Live |
| 102 | Lou Bega |
| 103 | Münchner Freiheit |
| 104 | Saturday Visuals |
| 105 | Sat 16.30 MA:RK |
| 106 | Sat 17.00 Rewi |
| 107 | Sat 17.45 Medun x Jardin |
| 108 | Sat 18.30 Slashy Disco |
| 109 | Sat 19.30 Glockenbach |
| 110 | Sat 20.30 Toby Romeo |
| 111 | Utility |
| 112 | Global Strobes |

Links: **UP / PAGE / DOWN** wie in der Standardbelegung. PAGE führt zur Freitag-Seite. **BANK ◀ / ▶** wechseln die Clipbelegung derselben Seite. Die Bankanzeige **FX >** öffnet Seite 112. Das Öffnen einer Seite startet keinen Clip.

Die sieben Kameratasten bleiben in der untersten Zeile. **ZIEL MAIN / IMAG** wechselt deren Profil gemeinsam. **CAM AUS** beendet den Main-Kameralook; im IMAG-Modus heißt die Taste **FX AUS** und erhält den laufenden Live-Eingang.

Auf der Notfallseite stehen statt Kameras weitere Meldungen. Diese werden nur auf IMAG ausgelöst. **MELD. AUS** beendet die laufende Meldung. Die rote NOTFALL-Taste öffnet die Seite, startet aber noch keine Meldung.

## Globale Strobes

Seite 112: obere Reihe Main, zweite Reihe IMAG. Je Ziel: Schwarz und Weiß mit einem oder zwei Zyklen pro Beat, Rot mit zwei Zyklen pro Beat sowie ein weicher weißer Puls bis 35 % Deckkraft. Taste gedrückt halten; beim Loslassen endet der Effekt. Beide Ziele können gleichzeitig aktiv sein. Innerhalb eines Ziels löst eine neue Variante die vorherige ab.

MAIN AUS, IMAG AUS oder ALLE AUS schalten die betreffenden Effekte aus. UP, DOWN und ZUR. SHOW führen zur ursprünglichen Künstlerseite und beenden die Strobes. Beim Öffnen einer Showseite werden Strobes ebenfalls beendet.

Bei laufender Notfallmeldung sind IMAG-Strobes gesperrt. Die Anzeige zeigt dann **IMAG SPERR**. Der Controller prüft auch manuell in Arena gestartete Notfallmeldungen.

In Arena stehen die Effekte im **Group-Inspektor**, auf Content als `KM …`, auf Imag als `KM IMAG …`. Unter den vorhandenen Effekten nach unten scrollen oder Transform/Crop zuklappen. Die harten Varianten werden über ihre Effekt-Deckkraft freigegeben; der Bypass wird von BPM animiert. Der weiche Puls verwendet einen statischen Bypass als Freigabe. Die Companion-Tasten bedienen diese Einstellungen gemeinsam.

## Layer und Routing

Reihenfolge von unten nach oben: Content Fallback, Content Base, Content Overlay, Content Camera Remix, Content Logo, Imag Fallback, Imag Input, Imag Looks, Imag Overlay. Zwei zusätzliche leere Layer können vorhanden sein.

Content Overlay gehört zur Content-Gruppe und liegt unter den Kamera-Looks. Imag Input bleibt **Layer 7**. Die Video-Router beziehen sich auf diesen Eingang; nach Änderungen der Reihenfolge muss das Routing erneut geprüft werden.

Die Controller-Zuordnung verwendet Clip- und Layer-IDs sowie Medienpfade. Umbenannte, verschobene, ersetzte oder gelöschte Clips erfordern eine aktualisierte Zuordnung. **Nur die Selection zu ändern beeinflusst das Wiedergabeziel nicht.** Ein Clip pro Layer kann laufen. Main-/IMAG-Clips werden einzeln ausgelöst.

TAP BPM und SYNC RESET steuern Arenas bestehendes Tempo. Der externe Audioeingang muss in Arena eingerichtet werden; er liefert für FFT-Effekte Audiopegel, aber nicht automatisch einen zuverlässigen BPM-Takt.
