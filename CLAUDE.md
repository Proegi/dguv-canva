# CLAUDE.md: DGUV HQ (Canva-Fassung der LF2 Prüfhalle)

Diese Fassung ist eine Kopie des Lernspiels `../Lernspiel` (Repo Proegi/LF2-Pruefhalle) für die grafische Überarbeitung mit three.js und Canva-Texturen. Repo: github.com/Proegi/dguv-canva, Pages: https://proegi.github.io/dguv-canva/. Änderungen hier fließen nicht automatisch ins Original zurück.

Projektbeschreibung für Claude (bzw. jedes KI-Werkzeug), das an diesem Repo mitarbeitet. Bitte vor der ersten Änderung vollständig lesen.

## Worum es geht

Browser-Lernspiel im Roblox-Stil für Auszubildende "Fachkraft für Veranstaltungstechnik" (BBS1 Mainz), 1. Ausbildungsjahr, Lernfeld 2:
"Veranstaltungs- und produktionstechnische Geräte und Bauelemente sowie Arbeitsmittel prüfen und warten".

Die Schülerinnen und Schüler (SuS) steuern eine Klötzchenfigur in der dritten Person. Sie starten im Startraum und gehen über einen Flur in drei weitere Räume. In jedem Raum lösen sie eine Aufgabe aus dem Lernfeld. Insgesamt gibt es vier Räume inklusive Startraum.

Veröffentlicht über GitHub Pages: https://proegi.github.io/LF2-Pruefhalle/

## Wer macht was

- Kollege: Startraum und Raum 1 (`js/raeume/startraum.js`, `js/raeume/raum1.js`)
- Lehrkraft (Repo-Inhaber): Raum 2 "Prüfhalle" und Raum 3 (`js/raeume/raum2.js` mit `js/raum2/`, `js/raeume/raum3.js`)

Fremde Räume nicht verändern. Wenn für den eigenen Raum etwas am Spielkern fehlt, im Pull Request beschreiben.

## Wichtigste Regeln

1. Eigener Branch. Arbeite nie direkt auf `main`. Lege einen eigenen Branch an (z. B. `kollege/raum1`), committe dort und stelle einen Pull Request. `main` ist das, was auf GitHub Pages live läuft.
2. Grafische Überarbeitung läuft (seit 2026-12-11, nur in dieser Kopie): Texturen, Licht und Schatten sind erlaubt. Texturen stammen aus Canva (KI-Bildgenerierung, Free-Kontingent pro Monat begrenzt) und liegen als Quellbilder in `bilder/texturen/`. Gegenstände müssen weiterhin erkennbar sein.
3. Ein Raum, eigene Dateien. Jeder Raum steckt in `js/raeume/<raum>.js`, größere Räume lagern Teile in einen eigenen Ordner aus (z. B. `js/raum2/`). So können mehrere Leute parallel an verschiedenen Räumen arbeiten, ohne sich in die Quere zu kommen. Änderungen an `js/main.js` oder `js/welt.js` (Spielkern, Grundriss) nur, wenn wirklich nötig, und im Pull Request begründen.

## Technik

- three.js 0.170.0 über Import-Map von unpkg (nur Kernmodul, siehe `index.html`). Derzeit nur einfache Grundkörper (`BoxGeometry`, `CylinderGeometry`, `ConeGeometry`), `MeshLambertMaterial`, `CanvasTexture` für Schilder und Bilder.
- three.js wird in `index.html` als Modul geladen und als `window.THREE` bereitgestellt. Die Spieldateien sind klassische Skripte (keine ES-Module, kein `import`/`export`), damit `index.html` auch per Doppelklick ohne Webserver startet. Jede Datei ist in `(() => { ... })();` gekapselt und meldet sich über `window.LF2` an. Neue Dateien in die Liste `DATEIEN` in `index.html` eintragen.
- Kein Build-Schritt, keine npm-Abhängigkeiten.
- Spielstand in `localStorage` mit Präfix `lf2spiel_`.
- Optik: `js/optik.js` (Tone Mapping, Sonne mit Schatten, Himmel, Weltkoordinaten-UVs, Schatten auch für später erzeugte Modelle). `js/texturen.js` enthält die Texturen als Data-URLs, weil WebGL über file:// keine Bilddateien laden darf. Neu erzeugen mit einem Pack-Skript: Bild nach `bilder/texturen/NAME.jpg`, dann als `NAME: 'data:image/jpeg;base64,...'` in `texturen.js` eintragen. Bodenbelag je Raum steht in `BELAG` in `welt.js`, Wände nutzen `wand`. Der Himmel ist selbst erzeugt (kein Canva). Prüflinge, Prüfgerät und Netzdose baut `optik.js` über `fein()` mit abgerundeten Quadern und physikalischen Materialien (Metall, Lack) samt Studio-Umgebung, dafür ist `window.THREE` eine veränderbare Kopie und `index.html` lädt RoundedBoxGeometry und RoomEnvironment. Die Geräteansicht hat Schatten und eine Gummimatte mit Canva-Textur. Auf Touchgeräten halbiert `optik.js` die Schattenkarte und begrenzt die Pixeldichte. Alle Räume und der Flur haben ein Dach (wirft keinen Schatten). Statt die Kamera vor Wände zu ziehen, schneidet `durchsichtAktualisieren` in `optik.js` ein rundes Loch in Wände, Dach, Sockelleisten und Türschilder, sobald sie die Figur verdecken (Shader über `onBeforeCompile`, neue Hindernisse mit `durchsichtHindernis`). Die Kamera startet mit dem kleinsten Abstand (3), am Handy zoomt man mit zwei Fingern. Der Hallenboden ist die Canva-Textur ohne Kreisflecken, mit Estrich-Wolken und Schnittfugen (bearbeitet mit Python), Hallenboden und Terrazzo sind leicht versiegelt (MeshPhysicalMaterial). Figur (schwarze Arbeitskleidung, Sicherheitsstiefel) und die Deko der Prüfhalle (Flightcases, Palette, Traverse, Regal, Lautsprecher, Feuerlöscher, Laufweg, Gummimatte) stammen aus dguv-hq-hq.

## Aufbau

```
index.html            Seite, HUD, Aufgabenfenster, Import-Map
js/main.js            Spielkern: Figur, Steuerung, Kamera, Kollision, Stationen, Fortschritt
js/einstellungen.js   Esc öffnet die Einstellungen (Mausempfindlichkeit, gespeichert unter lf2spiel_maus, main.js rechnet mit window.LF2.mausEmpfindlichkeit)
js/handy.js           Handy- und Tabletsteuerung (Joystick, Benutzen, Springen, Protokoll, Diagramm), schickt dieselben Tastenereignisse wie die Tastatur
js/welt.js            Grundriss: Böden, Wände, Türen, Türschilder (RAEUME, FLUR)
js/raeume/startraum.js  Kollege
js/raeume/raum1.js      Kollege
js/raeume/raum2.js      Prüfhalle: Aufbau, Förderband, Pult, Katapult, Wichtel, Sirenen, Ablauf
js/raum2/geraete.js     Prüfhalle: Gerätedaten und 3D-Modelle der Prüflinge
js/raum2/messung.js     Prüfhalle: Messlogik und Bedienfeld des Prüfgeräts
js/raum2/protokoll.js   Prüfhalle: Prüfprotokoll mit Druckansicht
js/raum2/ansicht.js     Prüfhalle: Geräteansicht (drehen, Prüfspitze, Stecker per Drag and Drop, "Wie messe ich?")
js/raum2/verkabelung.js Prüfhalle: Prüfgerät, Doppelsteckdose (links Prüfling, rechts Netzkabel des Prüfgeräts), Prüfspitze und Kabel (Ansicht und Prüfplatz)
js/raum2/zertifikat.js  Prüfhalle: Zertifikat mit Verlauf (Fehlentscheidungen, zurückgegebene Protokolle, rein informativ)
js/raum2/diagramm.js    Prüfhalle: Ablaufdiagramm DIN VDE 0701/0702 (nach Amprobe, selbst gezeichnet) für Metaplanwände und "Wie messe ich?"
js/raum2/klebestation.js Prüfhalle: Klebestation, Prüfplakette mit Edding beschriften (Systemdatum, DGUV Vorschrift 3 Tabelle 1 B), Regeln und Fenster
js/raum2/glossar.js      Prüfhalle: Glossar der Fachbegriffe (Taste G, Buchoptik, Suche, Register, Messungen mit aufklappbarer Durchführung). Neue Fachbegriffe in `EINTRAEGE` ergänzen
bilder/dguv3_tabelle_1b.png  Ausschnitt aus der DGUV Vorschrift 3 (Tabelle 1 B), wird an der Klebestation aufgeklappt
js/raeume/raum3.js      Lehrkraft
```

Grundriss (Meter, Draufsicht, Norden oben, z wird nach Süden größer):

```
 x: -36                    0                    36
                          +--------------------+   z = -31
           +--------------+                    |   z = -26 (Nordwand Prüfhalle)
           |  Prüfhalle   |       Raum 3       |   Prüfhalle: x -27 bis -2.5, z -24 bis -3
           |  (Raum 2)    |                    |
     +---------------[ ]--+--[ ]---------------+   z = -3   Türen bei x = -6 und x = 6
     |                   Flur                  |
     +----[ ]-----+----[ ]----+----------------+   z = 3    Türen bei x = -23 und x = 0
     |            | Startraum |                     Startraum bis z = 21
     |   Raum 1   +-----------+                     Raum 1 bis z = 27
     +------------+                                 Raum 1: x -36 bis -10, Startraum: x -10 bis 10
```

Türen sind 3 m breit und 3 m hoch, Wände 5 m hoch. Fenster und Klappen stehen in `OEFFNUNGEN` in `js/welt.js`.

## Schnittstelle für Räume

Jede Raumdatei registriert sich mit `window.LF2.raeume.<raumId> = { aufbauen };` und baut den Raum in `aufbauen(ctx)` auf. `ctx` enthält:

- `ctx.raum`: Bereich `{ x1, x2, z1, z2, tuer }` in Weltkoordinaten, `ctx.mitte`: `{ x, z }`
- `ctx.box(w, h, d, farbe, x, y, z, { kollision })`: Quader, `y` ist die Unterkante. Standardmäßig mit Kollision (man kann draufspringen).
- `ctx.schild(text, farbe, breite, hoehe)`: Schild mit Text (Plane, Vorderseite zeigt nach +z, ggf. `rotation.y` setzen)
- `ctx.station({ x, z, titel, farbe, aktion, reichweite })`: Sockel mit schwebendem Würfel. In der Nähe erscheint "E: titel", Taste E ruft `aktion()` auf.
- `ctx.zeigePanel(htmlOderElement, beimSchliessen)` / `ctx.schliessePanel()`: Aufgabenfenster (Steuerung ist währenddessen gesperrt)
- `ctx.fortschritt`: `lesen(k)`, `schreiben(k, v)`, `istErledigt(raumId)`, `erledigt(raumId)` (zählt im HUD)
- `ctx.gruppe`: `THREE.Group` des Raums, `ctx.THREE`: three.js
- `ctx.interaktion({ x, z, titel, aktion, reichweite, aktiv })`: unsichtbarer Interaktionspunkt für eigene Modelle (`titel` darf eine Funktion sein, `aktiv()` schaltet ihn zeitweise ab)
- `ctx.sperre(x1, z1, x2, z2)`: unsichtbare Wand für die Spielfigur
- `ctx.taste(code, f)`: eigene Taste (z. B. `'KeyQ'`), `ctx.jedesBild(f(dt))`: Animation pro Bild
- `ctx.spieler` (Position), `ctx.haende.links/rechts` (Arme der Figur, `userData.halten` hält den Arm fest), `ctx.ortVon(x, z)`, `ctx.panelOffen()`
- `ctx.zeigePanel(inhalt, beimSchliessen, { breit: true })` für ein breites Fenster
- `ctx.zeigeEbene(element, beimSchliessen)` / `ctx.schliesseEbene()` / `ctx.ebeneOffen()`: zweites Fenster über dem Panel (Prüfhalle: Protokoll während der Messung)
- `ctx.taste(code, f, { immer: true })`: Taste wirkt auch bei offenem Fenster (Prüfhalle: Tab für das Protokoll)
- `ctx.figur` (`kopf`, `gesicht`), `ctx.steuerung(an)`: Figur für Zwischensequenzen, Steuerung sperren und freigeben
- Steuerung: Shift = rennen. Die Maus dreht die Kamera ohne Klick (Pointer Lock beim Klick ins Bild oder beim Loslaufen, Esc gibt sie frei, Fenster geben sie automatisch frei). Finger und Stift drehen per Ziehen. Auf Touchgeräten erscheinen Joystick und Knöpfe aus `js/handy.js` (ab der ersten Berührung oder bei Touch als Hauptzeiger), die Tastenlegende verschwindet dann. Neue Tasten für Räume dort als Knopf ergänzen, falls sie auf dem Handy nötig sind.
- Oben links steht nur die Tastenlegende (`#steuerung`). Ort, Erledigt-Stand (`#hud`) und die Prüfhallen-Anzeige "Geprüfte Geräte" sind ausgeblendet.
- Schilder in der Welt nur, wenn die Lehrkraft sie ausdrücklich wünscht. Das Türschild der Prüfhalle lautet "DIN VDE 0701/0702" (`tuerschild` in `RAEUME`).

Prüfhalle: Tab öffnet und schließt das Protokoll (in der Geräteansicht auch per Knopf, fürs Tablet). Den Netzstecker steckt man nur per Ziehen ein (Maus oder Finger). Erklärungen und Hilfetexte (z. B. zur Bedienung) nur dort einbauen, wo der Nutzer es ausdrücklich sagt. Taste G öffnet das Glossar (auch über anderen Fenstern, auf dem Handy der Knopf Glossar). Ein Schild an der Anlieferung (früherer Platz des Terminals, leicht zur Raummitte gedreht) weist darauf hin. Das erste Gerät ist bei allen der Moving Head (Tutorial), der Rest kommt in zufälliger Reihenfolge. In der Geräteansicht steht neben "Prüfspitze abnehmen" der Knopf "Netzstecker ausstecken". Die Hilfe beim ersten Messen (`js/raum2/ansicht.js`, Block "Hilfe") führt aus einer Schrittliste je Gerät durch Stecker, Prüfspitze, Protokollkopf, Ablaufdiagramm (Bereich der Schutzklasse blinkt), jede Messung samt Protokollzeile und Abschluss. Sie lässt sich mit Zurück und Weiter steuern und ausblenden, der weiße Knopf unter dem Bild startet sie neu. Am Terminal (Nordwand, rechts neben dem Katapult) lassen sich schon geprüfte Geräte noch einmal prüfen (zählt nicht doppelt). Durchgefallene Geräte fliegen durch das Fenster (Rollladen geht nur beim Wurf auf) in den Brennofen. Die LED-Bande an der Nordwand zeigt den Stand. Bild 1 bis 3 hängen an der Südwand, Bild 4 und Bild 5 (Plakette kleben) an der Westwand. Raum-Eckwerte stehen als WEST/OST/NORD oben in raum2.js. Rot bei einem defekten Gerät zählt nur, wenn der Mangel im Protokoll steht (`pruefeMangel`), sonst kommt wie bei Grün mit falschem Protokoll die Veranstaltungswichtel-Hand 1 mit dem Klemmbrett. Die Wichtel heißen "Hand 1" bis "Hand 10" (Namensschild in der Nähe), nach einer Explosion rücken die nächsten Nummern nach. Q zeigt das Ablaufdiagramm groß (auch über der Geräteansicht), die Metaplanwände stehen hinter dem Förderband. Versteckt an der Nordwand hinter der Metaplanwand mit dem Ablaufdiagramm setzt ein Debug-Knopf die Prüfhalle nach zwei Rückfragen zurück (nur Schlüssel `lf2spiel_r2_*` und `erledigt_raum2`). Sind alle Geräte geprüft, druckt der Drucker neben der Tür ein Zertifikat (als PDF speicherbar) mit dem Verlauf als Rückmeldung für die Lehrkraft; gezählt wird in `r2_statistik`. Versteckter Debug (kein sichtbarer Knopf): dreimal kurz hintereinander auf den farbigen Rand über dem Fenster klicken, etwa 5 mm vom linken Ende (`debugRandEinbauen` in `js/raum2/protokoll.js`, wirkt auf Fenster mit `data-debug`). Im Protokoll füllt das alles richtig aus und gibt das Pult frei, an der Klebestation markiert es Monat und Jahr richtig (aufkleben muss man selbst). Beim Speichern mit offenen Feldern kommt ein Hinweis mit gelber Markierung (kein Zwang; steht irgendwo n.i.O., werden die übrigen Prüfschritte nicht verlangt). Bei fehlerfreien Geräten zählt Grün nur, wenn das Protokoll vollständig und richtig ist (Musterlösung je Gerät in `loesung` in `js/raum2/geraete.js`, Prüfung in `js/raum2/protokoll.js`). Neue Geräte brauchen deshalb immer einen `loesung`-Eintrag. Die Messungen wählt man im Protokoll pro Zeile selbst (Reihenfolge = Zeilennummer); `loesung.folge` legt Ablauf und Reihenfolge laut Diagramm fest. Unnötige Messungen meldet Hand 1 schon beim PDF-Speichern (`unnoetig`), das Pult bleibt dann zu. Die Erklärungen zum Ablaufdiagramm stehen bei Q und in "Wie messe ich?" als kopierbarer Text (`erklaerungHtml`).

Hinweise und Reihenfolge (Prüfhalle): Die Geräte kommen je Spielstand in zufälliger Reihenfolge (`r2_reihenfolge`, alte Spielstände behalten die feste Reihenfolge). Nach Fehlabgaben (falsches Protokoll oder falsche Entscheidung, gezählt je Gerät) gibt Hand 1 gestaffelt Hinweise (`hinweisStufe` in `js/raeume/raum2.js`): Geräte 1 bis 3 genauer Grund mit Lösung, Geräte 4 und 5 grober Hinweis und ab der 3. Fehlabgabe die Lösung, ab Gerät 6 nichts, ab der 3. Fehlabgabe grober Hinweis, ab der 5. die Lösung. Verratene Lösungen ab Gerät 4 stehen im Zertifikat (`statistik.verraten`). Texte dazu: `fehlerTexte` in `js/raum2/protokoll.js`. Bei Schutzklasse I gelten nach der Isolationsmessung Schutzleiterstrom und Ersatzableitstrom beide, auch zusammen (`unnoetig`). Messzeilen zählen nur mit Messwert, ein zweiter Klick auf i.O./n.i.O. nimmt die Auswahl zurück. Beim allerersten Gerät mit Messgerät führt eine blinkende Schrittanleitung durch die Bedienung (`r2_guide_fertig`, `js/raum2/ansicht.js`).

Klebestation: Wird ein fehlerfreies Gerät richtig als grün entschieden, fährt es zur Klebestation hinter dem Pult (Tisch bei x -15,2). Dort legen die SuS das Prüfintervall fest, indem sie auf der Plakette Monat und Jahr der nächsten Prüfung mit dem Edding markieren (Mauszeiger wird zum Edding). Das heutige Datum kommt aus der Systemzeit. Oben links steht eine Info zum Prüfling mit Einsatzort und Fehlerquote (2-Prozent-Regel). Die Tabelle 1 B lässt sich als Bild aufklappen. Als richtig gilt die zulässige Frist (Höchstwert) oder bis zu 1 Monat kürzer, nie länger. Wer deutlich kürzer wählt, bekommt von Hand 1 erklärt, dass frühere Prüfungen den Betrieb unnötig belasten. Bei falscher Frist verweist Hand 1 beim ersten Fehlversuch nur auf die Tabelle 1 B mit Stichwörtern (Spalte, „Richtwert“ bzw. „Fehlerquote < 2 Prozent“ und „Maximalwerte“, Bereich), ab dem zweiten Fehlversuch je Gerät erklärt sie den Fehler und nennt den richtigen Wert (`hinweis` und `loesungText` in `js/raum2/klebestation.js`). Jedes Gerät, das bestehen kann, braucht in `js/raum2/geraete.js` einen `plakette`-Eintrag (Bereich, Einsatzort, geprüft/auffällig; Fehlerquote nie genau 2 Prozent). Am Eingang steht ein Aufsteller, der auf die Gemälde hinweist.

Für Tests in der Browserkonsole: `LF2.spiel.spieler` (Position setzen), `LF2.spiel.kamera(yaw, pitch, abstand)`, `LF2.spiel.benutze()`.

Ein Raum gilt als geschafft, wenn er `ctx.fortschritt.erledigt('<raumId>')` aufruft.

## Inhalte aus dem Lernfeld

Welcher Raum welches Thema bekommt, legt die Lehrkraft fest. Bisher im Unterricht behandelt:

- Schutzarten (IP-Code, Typenschilder lesen, Mindestschutzart je Einsatzort)
- Schutzklassen I, II, III (am Gerät und Stecker erkennen, Geräte zuordnen)
- DGUV Vorschrift 3: Elektrofachkraft, Prüfpflichten, Prüffristen ortsveränderlicher Betriebsmittel
- DIN VDE 0701/0702: Prüfablauf, Messungen (Schutzleiterwiderstand, Isolationswiderstand, Ersatzableitstrom, Berührungsstrom)
- Gefahren des elektrischen Stroms (Körperwiderstand, Wirkungsbereiche, Fehlerfälle wie fehlender Schutzleiter)

Weitere Inhalte laut Rahmenlehrplan: Grundgrößen der Elektrotechnik, Messen von Spannung, Strom, Widerstand, Sicherheitsregeln, Sicht- und Funktionsprüfung mechanischer Arbeitsmittel, Instandsetzung und Entsorgung.

## Sprache und Stil in schülerseitigen Texten

- Deutsch, SuS werden mit "du" angesprochen, Aufträge im Singular
- Keine Gedankenstriche als Satzzeichen, kein Fettdruck, kein Komma vor "und"
- Keine Zeitangaben und keine festen Anzahlen in Aufgabenstellungen ("Ordne die Geräte zu" statt "Ordne die fünf Geräte zu")
- Keine Namen oder andere Personendaten abfragen
- Aufgaben als Situation aus dem Berufsalltag (Kunde, Lager, Veranstaltung), Auswählen und Begründen statt reines Abfragen
- Auswertung erst auf Klick (Prüfen-Button), Prüfen markiert immer alle Felder, nicht nur das erste falsche
- Richtige Antworten in Auswahllisten nicht immer an derselben Position
- Quellen ausgeschrieben: "DGUV Vorschrift 3", "DGUV Information 215-314", "DIN VDE 0701/0702"
- Fachlich korrekt bleiben, im Zweifel nachfragen statt erfinden
