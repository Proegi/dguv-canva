(() => {
// Prüfhalle: Glossar mit allen Fachbegriffen aus dem Spiel (Geräte, Protokoll, Messungen, Ablaufdiagramm, Gemälde, DGUV-Tabelle).
// G öffnet und schließt es (registriert in js/raeume/raum2.js). Aufgebaut wie ein Buch: Begriffe zum Aufklappen, Suche, Register A bis Z.
// Eintrag: e(Name, Kategorie, Erklärung, { d: Durchführung (aufklappbar), s: [siehe auch], a: Suchwörter, h: zusätzliches HTML })
// Verweis: v(Name, Ziel). Erklärt wird der Begriff, nicht das Vorgehen. Das Vorgehen steht nur bei den Messungen unter "Durchführung".

const KAT = {
  vor: 'Vorschriften und Personen',
  schutz: 'Schutzmaßnahmen',
  geraet: 'Geräte und Bauteile',
  stecker: 'Stecker und Leitungen',
  messen: 'Messen und Prüfen',
  prot: 'Protokoll und Fristen',
  grund: 'Grundlagen',
};

const e = (n, k, t, o = {}) => ({ n, k, t, ...o });
const v = (n, ziel) => ({ n, verweis: ziel });

const GRENZWERTE = `<table class="gl-tab"><tr><th></th><th>Schutzklasse I</th><th>Schutzklasse II</th><th>Schutzklasse III</th></tr>
  <tr><td>Schutzleiterwiderstand</td><td>unter 0,3 Ω</td><td></td><td></td></tr>
  <tr><td>Isolationswiderstand</td><td>über 1 MΩ</td><td>über 2 MΩ</td><td>über 0,25 MΩ</td></tr>
  <tr><td>Schutzleiter- oder Differenzstrom</td><td>unter 3,5 mA</td><td></td><td></td></tr>
  <tr><td>Ersatzableitstrom</td><td>unter 3,5 mA (ab 3,5 kW Leistung unter 1 mA je kW)</td><td>unter 0,5 mA</td><td></td></tr>
  <tr><td>Berührungs- oder Differenzstrom</td><td>unter 0,5 mA (nur an Teilen ohne Schutzleiter)</td><td>unter 0,5 mA</td><td></td></tr></table>`;

const EINTRAEGE = [
  // ---------- Vorschriften und Personen ----------
  e('DGUV', 'vor', 'Deutsche Gesetzliche Unfallversicherung. Der Dachverband der Berufsgenossenschaften und Unfallkassen gibt Vorschriften und Informationen zur Unfallverhütung heraus.'),
  e('DGUV Vorschrift 3', 'vor', 'Unfallverhütungsvorschrift „Elektrische Anlagen und Betriebsmittel“. Sie verlangt, dass elektrische Betriebsmittel regelmäßig auf ordnungsgemäßen Zustand geprüft werden. Die Prüffristen für ortsveränderliche Betriebsmittel stehen in Tabelle 1 B.', { s: ['Tabelle 1 B', 'Prüffrist', 'Elektrofachkraft'], a: 'dguv v3 unfallverhütung' }),
  e('Tabelle 1 B', 'vor', 'Tabelle der DGUV Vorschrift 3 für Wiederholungsprüfungen ortsveränderlicher elektrischer Betriebsmittel. Sie nennt Richtwerte und Maximalwerte für die Prüffrist, die Art der Prüfung und wer prüfen darf.', { s: ['Richtwert', 'Maximalwert', 'Fehlerquote'], a: 'dguv tabelle prüffristen' }),
  e('DIN VDE 0701/0702', 'vor', 'Norm für die Prüfung elektrischer Geräte. Teil 0701 gilt nach Instandsetzung oder Änderung, Teil 0702 für die Wiederholungsprüfung. Sie legt Prüfablauf, Messungen und Grenzwerte fest.', { s: ['Ablaufdiagramm', 'Grenzwert', 'Sichtprüfung'], a: 'din vde norm 0701 0702 vde' }),
  e('VDE', 'vor', 'Verband der Elektrotechnik Elektronik Informationstechnik. Er erarbeitet gemeinsam mit dem DIN die technischen Normen der Elektrotechnik.'),
  e('Elektrofachkraft', 'vor', 'Person mit fachlicher Ausbildung, Kenntnissen und Erfahrung in der Elektrotechnik, die Arbeiten beurteilen und mögliche Gefahren erkennen kann. Sie darf elektrische Betriebsmittel prüfen.', { s: ['Elektrotechnisch unterwiesene Person'] }),
  e('Elektrotechnisch unterwiesene Person', 'vor', 'Person, die über ihre Aufgaben und mögliche Gefahren unterrichtet wurde. Laut Tabelle 1 B darf sie ortsveränderliche Betriebsmittel prüfen, wenn geeignete Mess- und Prüfgeräte verwendet werden.', { s: ['Elektrofachkraft', 'Prüfgerät'], a: 'eup unterwiesen' }),
  e('BGI 608', 'vor', 'Frühere BG-Information zur Auswahl und zum Betrieb elektrischer Anlagen und Betriebsmittel auf Bau- und Montagestellen. Tabelle 1 B verweist darauf, wenn es um die kürzere Prüffrist auf Baustellen geht.', { s: ['Baustelle', 'Tabelle 1 B'] }),
  e('Betriebsmittel', 'vor', 'Alles, was zum Erzeugen, Verteilen oder Verbrauchen elektrischer Energie dient, zum Beispiel Scheinwerfer, Lautsprecher, Netzteile und Leitungen.', { s: ['Ortsveränderliches Betriebsmittel'] }),
  e('Ortsveränderliches Betriebsmittel', 'vor', 'Elektrisches Betriebsmittel, das im Betrieb bewegt wird oder leicht an einen anderen Ort gebracht werden kann und über einen Stecker angeschlossen ist. Alle Geräte der Prüfhalle gehören dazu.', { s: ['Betriebsmittel', 'Tabelle 1 B'], a: 'ortsveränderlich mobil' }),
  e('Ordnungsgemäßer Zustand', 'vor', 'Zustand, in dem ein Betriebsmittel alle Anforderungen erfüllt. Sichtprüfung und Messungen zeigen keinen Mangel. Genau das wird bei der Prüfung nach Tabelle 1 B festgestellt.', { s: ['Mangel', 'Sichtprüfung'] }),
  e('Verlängerungsleitung', 'vor', 'Leitung mit Stecker und Kupplung, mit der man den Abstand zwischen Netzsteckdose und Gerät überbrückt. Sie ist ein eigenes Betriebsmittel und wird mit geprüft.', { s: ['Geräteanschlussleitung', 'Steckvorrichtung'], a: 'verlängerungsleitungen' }),
  e('Geräteanschlussleitung', 'vor', 'Leitung, die ein Gerät mit der Netzsteckdose verbindet. Sie hat einen Stecker und ist am Gerät fest angeschlossen oder wird in eine Kaltgerätebuchse gesteckt.', { s: ['Anschlussleitung', 'Kaltgerätebuchse'] }),
  e('Steckvorrichtung', 'vor', 'Verbindung aus Stecker und Steckdose oder Kupplung, die sich ohne Werkzeug lösen lässt.', { s: ['Netzstecker'], a: 'steckvorrichtungen' }),
  e('Bewegliche Leitung', 'vor', 'Leitung, die flexibel ist und beim Gebrauch bewegt werden darf. Sie hat feindrähtige Adern und einen robusten Mantel.', { s: ['Festanschluss', 'Anschlussleitung'], a: 'bewegliche leitungen' }),
  e('Festanschluss', 'vor', 'Dauerhafte Verbindung ohne Stecker, zum Beispiel an Klemmen. Bei beweglichen Leitungen mit Stecker und Festanschluss steckt ein Ende in der Steckdose und das andere ist fest am Gerät angeschlossen.', { s: ['Bewegliche Leitung'] }),

  // ---------- Protokoll und Fristen ----------
  e('Prüfprotokoll', 'prot', 'Formular, in dem die Prüfung eines Geräts festgehalten wird: Gerätedaten, Sichtprüfung, Messungen mit Grenzwert und Messwert, Prüfergebnis und nächster Prüftermin. Es dient als Nachweis der Prüfung.', { s: ['Sichtprüfung', 'Grenzwert', 'Messwert', 'Prüfergebnis'], a: 'messprotokoll protokoll klemmbrett' }),
  e('Prüfanlass', 'prot', 'Grund der Prüfung. Im Protokoll wählt man zwischen Neugerät und Wiederholungsprüfung.', { s: ['Neugerät', 'Wiederholungsprüfung'] }),
  e('Neugerät', 'prot', 'Neu angeliefertes Gerät, das noch nie geprüft wurde. Es wird vor dem ersten Einsatz geprüft.', { s: ['Prüfanlass', 'Wiederholungsprüfung'], a: 'erstprüfung neu' }),
  e('Wiederholungsprüfung', 'prot', 'Regelmäßige Prüfung eines Geräts, das schon im Einsatz war. Sie findet nach Ablauf der Prüffrist statt, wenn die Prüfplakette abgelaufen ist.', { s: ['Prüffrist', 'Prüfplakette', 'Tabelle 1 B'], a: 'wiederholungsprüfungen' }),
  e('Sichtprüfung', 'prot', 'Prüfung durch genaues Ansehen des Geräts. Beurteilt werden Typenschild mit Warnhinweisen, Gehäuse und Schutzabdeckungen, Anschlussleitung mit Stecker sowie Biegeschutz und Zugentlastung. Bei einem Mangel wird nicht gemessen.', { s: ['Typenschild', 'Zugentlastung', 'Mangel'], a: 'sichtprüfung gehäuse schutzabdeckung warnhinweis kennzeichnung biegeschutz' }),
  e('i.O.', 'prot', 'In Ordnung. Der Prüfpunkt oder Messwert erfüllt die Anforderung.', { s: ['n.i.O.', 'Grenzwert'], a: 'in ordnung bewertung' }),
  e('n.i.O.', 'prot', 'Nicht in Ordnung. Der Prüfpunkt oder Messwert erfüllt die Anforderung nicht. Das ist ein Mangel, das Gerät besteht nicht.', { s: ['i.O.', 'Mangel'], a: 'nicht in ordnung bewertung' }),
  v('Bewertung', 'i.O.'),
  e('Mangel', 'prot', 'Abweichung von den Anforderungen, zum Beispiel ein beschädigtes Kabel oder ein Messwert außerhalb des Grenzwerts. Ein Gerät mit Mangel darf nicht benutzt werden.', { s: ['n.i.O.', 'Prüfergebnis'], a: 'mängel' }),
  e('Prüfergebnis', 'prot', 'Gesamtaussage der Prüfung im Protokoll: keine Mängel festgestellt oder Mängel festgestellt. Daraus folgt, ob das Gerät besteht.', { s: ['Mangel', 'Prüfprotokoll'] }),
  e('Prüftermin', 'prot', 'Zeitpunkt der nächsten Prüfung. Er ergibt sich aus der Prüffrist und steht im Protokoll und auf der Prüfplakette.', { s: ['Prüffrist', 'Prüfplakette'], a: 'nächster termin' }),
  e('Prüffrist', 'prot', 'Zeitraum zwischen zwei Prüfungen. Der Richtwert beträgt 6 Monate, auf Baustellen 3 Monate. Bei niedriger Fehlerquote darf die Frist bis zu den Maximalwerten verlängert werden.', { s: ['Richtwert', 'Maximalwert', 'Fehlerquote', 'Tabelle 1 B'], a: 'prüffristen intervall' }),
  e('Richtwert', 'prot', 'Übliche Prüffrist laut Tabelle 1 B: 6 Monate, auf Baustellen 3 Monate. Er gilt, wenn die Fehlerquote nicht niedrig genug ist.', { s: ['Prüffrist', 'Maximalwert'] }),
  e('Maximalwert', 'prot', 'Längste zulässige Prüffrist bei niedriger Fehlerquote: ein Jahr auf Baustellen, in Fertigungsstätten und Werkstätten, zwei Jahre in Büros. Eine längere Frist ist nicht zulässig.', { s: ['Richtwert', 'Fehlerquote'], a: 'maximalwerte höchstwert' }),
  e('Fehlerquote', 'prot', 'Anteil der geprüften Betriebsmittel eines Betriebsbereichs, die von den Grenzwerten abweichen. Unter 2 Prozent darf die Prüffrist verlängert werden, sonst gilt der Richtwert.', { s: ['Prüffrist', 'Betriebsbereich', 'Maximalwert'], a: 'quote prozent' }),
  e('Prüfplakette', 'prot', 'Aufkleber am Gerät, der zeigt, bis wann die nächste Prüfung fällig ist. Monat und Jahr des Prüftermins sind darauf markiert.', { s: ['Prüftermin', 'Prüffrist'], a: 'plakette prüfplaketten aufkleber edding' }),
  e('Betriebsbereich', 'prot', 'Einsatzumgebung eines Geräts, zum Beispiel Baustelle, Fertigungsstätte, Werkstatt oder Büro. Er bestimmt die Prüffrist, weil Beanspruchung und Fehlerquote verschieden sind.', { s: ['Baustelle', 'Werkstatt', 'Büro', 'Fehlerquote'], a: 'einsatzort' }),
  e('Baustelle', 'prot', 'Betriebsbereich mit hoher Beanspruchung durch Staub, Nässe und rauen Umgang. Richtwert 3 Monate, Maximalwert ein Jahr.', { s: ['Betriebsbereich', 'Richtwert', 'BGI 608'], a: 'baustellen montagestelle' }),
  e('Fertigungsstätte', 'prot', 'Betriebsbereich, in dem produziert wird. Maximalwert der Prüffrist bei niedriger Fehlerquote: ein Jahr.', { s: ['Werkstatt', 'Betriebsbereich', 'Maximalwert'], a: 'fertigungsstätten' }),
  e('Werkstatt', 'prot', 'Betriebsbereich, in dem Geräte gebaut, gewartet oder gelagert werden. Maximalwert der Prüffrist bei niedriger Fehlerquote: ein Jahr.', { s: ['Fertigungsstätte', 'Betriebsbereich', 'Maximalwert'], a: 'werkstätten' }),
  e('Büro', 'prot', 'Betriebsbereich mit geringer Beanspruchung. Maximalwert der Prüffrist bei niedriger Fehlerquote: zwei Jahre.', { s: ['Betriebsbereich', 'Maximalwert'], a: 'büros' }),
  e('Ident.-Nr.', 'prot', 'Interne Nummer, mit der ein Gerät im Betrieb eindeutig erfasst wird. Sie hilft, Prüfungen dem richtigen Gerät zuzuordnen.', { s: ['Serien-Nr.'], a: 'identnummer identifikationsnummer' }),
  e('Serien-Nr.', 'prot', 'Fertigungsnummer des Herstellers. Sie steht auf dem Typenschild und kennzeichnet genau dieses Gerät.', { s: ['Ident.-Nr.', 'Typenschild'], a: 'seriennummer' }),
  e('Prüfer', 'prot', 'Person, die die Prüfung durchführt und im Protokoll bestätigt.', { s: ['Elektrofachkraft', 'Elektrotechnisch unterwiesene Person'], a: 'prüferin' }),
  e('Prüfling', 'prot', 'Das Gerät, das gerade geprüft wird.', { s: ['Prüfprotokoll'] }),
  e('Grenzwert', 'prot', 'Wert, den eine Messung einhalten muss. Bei Widerständen muss der Messwert über oder unter dem Grenzwert liegen, bei Strömen darunter. Die Grenzwerte hängen von der Schutzklasse ab.', { h: GRENZWERTE, hLabel: 'Grenzwerte nach Schutzklasse', s: ['Messwert', 'Schutzklasse', 'Ablaufdiagramm'], a: 'grenzwerte limit' }),
  e('Messwert', 'prot', 'Wert, den das Prüfgerät bei einer Messung anzeigt. Er wird mit dem Grenzwert verglichen und bestimmt, ob die Messung i.O. oder n.i.O. ist.', { s: ['Grenzwert', 'i.O.', 'n.i.O.'], a: 'messwerte' }),
  e('Ablaufdiagramm', 'prot', 'Schaubild zur DIN VDE 0701/0702. Es zeigt für jede Schutzklasse, welche Messungen in welcher Reihenfolge nötig sind und welche Grenzwerte gelten. Die Fußnoten erklären Sonderfälle.', { s: ['DIN VDE 0701/0702', 'Schutzklasse', 'Grenzwert'], a: 'diagramm ablauf metaplanwand fußnoten' }),

  // ---------- Messen und Prüfen ----------
  e('Prüfgerät', 'messen', 'Gerät, das die Messungen nach DIN VDE 0701/0702 durchführt. Es hat eine Prüfsteckdose für den Prüfling, eine Buchse für die Prüfspitze, einen Drehschalter für die Messart und eine Starttaste.', { s: ['Prüfsteckdose', 'Prüfspitze', 'Drehschalter'], a: 'messgerät prüftec' }),
  v('Messgerät', 'Prüfgerät'),
  e('Prüfsteckdose', 'messen', 'Steckdose am Prüfgerät. Der Prüfling wird hier angeschlossen, damit das Prüfgerät die Messung steuert und gefahrlos durchführt.', { s: ['Netzsteckdose', 'Prüfgerät'] }),
  e('Netzsteckdose', 'messen', 'Normale Steckdose mit Netzspannung. Bei den Strommessungen steckt der Prüfling hier, das Gerät läuft dann wie im Betrieb.', { s: ['Netzspannung', 'Prüfsteckdose'] }),
  e('Prüfspitze', 'messen', 'Messleitung mit Metallspitze, die an ein berührbares Teil des Geräts gelegt wird. Sie stellt die Verbindung zwischen Prüfgerät und Gerätegehäuse her. Auf Lack oder Kunststoff entsteht keine leitende Verbindung.', { s: ['Berührbares leitfähiges Teil', 'Prüfgerät'], a: 'messspitze sonde' }),
  e('Prüfadapter', 'messen', 'Zwischenstück, mit dem sich Geräte mit besonderem Stecker an die Prüfsteckdose anschließen lassen, zum Beispiel ein Gerät mit Hohlstecker.', { s: ['Hohlstecker', 'Prüfsteckdose'] }),
  e('Drehschalter', 'messen', 'Wahlschalter am Prüfgerät, mit dem die Messart eingestellt wird: OFF, R-PE, R-ISO, I-EA oder I-ABL.', { s: ['Prüfgerät'] }),
  e('Startrelais', 'messen', 'Schalter im Gerät, der erst unter Netzspannung schließt. Bei der Isolations- und Ersatzableitstrommessung bleibt er offen, Fehler dahinter werden nicht erfasst. Deshalb wird bei solchen Geräten der Strom direkt gemessen.', { s: ['Isolationswiderstand', 'Schutzleiterstrom', 'Soft-Touch-Taster'], a: 'relais' }),
  e('Schutzleiterwiderstand (R-PE)', 'messen',
    'Widerstand der Schutzleiterverbindung zwischen dem Schutzkontakt des Steckers und berührbaren Metallteilen, die mit dem Schutzleiter verbunden sind. Er muss klein sein, damit im Fehlerfall der Strom sicher abfließt. Ein zu hoher Wert heißt: Die Schutzleiterverbindung ist schlecht oder unterbrochen, ein Gehäuse könnte bei einem Fehler Spannung führen. Zeigt das Display „> 19,99 Ω“, besteht keine leitende Verbindung, etwa weil die Prüfspitze nicht am Schutzleitermetall liegt. Der Grenzwert gilt bis 5 m Leitungslänge, je weitere 7,5 m kommen 0,1 Ω dazu, höchstens 1 Ω.',
    { d: 'Der Prüfling steckt in der Prüfsteckdose des Prüfgeräts. Die Prüfspitze liegt an blankem Metall mit Schutzleiterverbindung, zum Beispiel an der Erdungsschraube. Drehschalter auf R-PE, dann START. Das Prüfgerät misst mit 200 mA.', s: ['Schutzleiter', 'Erdungsschraube', 'Schutzklasse I'], a: 'r-pe rpe schutzleiter widerstand' }),
  v('R-PE', 'Schutzleiterwiderstand (R-PE)'),
  e('Isolationswiderstand (R-ISO)', 'messen',
    'Widerstand der Isolierung zwischen den spannungsführenden Leitern und den berührbaren Teilen. Er muss groß sein. Ein zu kleiner Wert heißt: Die Isolierung ist beschädigt, feucht oder verschmutzt und Strom kann auf berührbare Teile übergehen. „> 299 MΩ“ im Display bedeutet, dass die Isolierung praktisch keinen Strom durchlässt.',
    { d: 'Der Prüfling steckt in der Prüfsteckdose und ist eingeschaltet. Schutzklasse I: ohne Prüfspitze. Schutzklasse II und III: Prüfspitze an berührbares Metall. Drehschalter auf R-ISO, dann START. Das Prüfgerät misst mit 500 V Gleichspannung.', s: ['Isolierung', 'Startrelais', 'Megaohm'], a: 'r-iso riso isolation isolationsmessung' }),
  v('R-ISO', 'Isolationswiderstand (R-ISO)'),
  e('Ersatzableitstrom (I-EA)', 'messen',
    'Strom, der bei einer Ersatzmessung über die Isolierung zu berührbaren Teilen abfließt. Das Prüfgerät legt dafür eine ungefährliche Spannung an, am Gerät liegt keine Netzspannung. Er sagt dasselbe aus wie der Schutzleiterstrom. Ein zu großer Wert heißt: Die Isolierung lässt zu viel Strom durch. Wie beim Isolationswiderstand werden Teile hinter einem Startrelais nicht erfasst.',
    { d: 'Aufbau wie bei R-ISO: Der Prüfling steckt in der Prüfsteckdose und ist eingeschaltet, bei Schutzklasse II liegt die Prüfspitze an berührbarem Metall. Drehschalter auf I-EA, dann START.', s: ['Ableitstrom', 'Schutzleiterstrom', 'Startrelais'], a: 'i-ea iea ersatzableitstrommessung' }),
  v('I-EA', 'Ersatzableitstrom (I-EA)'),
  e('Schutzleiterstrom (I-ABL)', 'messen',
    'Strom, der im Betrieb unter Netzspannung über den Schutzleiter zur Erde abfließt. Ein zu großer Wert heißt: Im Gerät fließt unzulässig viel Strom aus den aktiven Leitern zum Gehäuse, zum Beispiel durch eine beschädigte Isolierung. Bei Schutzklasse II und III gibt es keinen Schutzleiter und damit auch keinen Schutzleiterstrom.',
    { d: 'Der Prüfling steckt in der Netzsteckdose und ist eingeschaltet. Es liegt keine Prüfspitze an. Drehschalter auf I-ABL, dann START. Das Gerät läuft dabei mit Netzspannung.', s: ['Ableitstrom', 'Differenzstrom', 'Schutzleiter'], a: 'i-abl iabl schutzleiterstrommessung' }),
  v('I-ABL', 'Schutzleiterstrom (I-ABL)'),
  e('Berührungsstrom', 'messen',
    'Strom, der über einen Menschen fließen würde, der ein berührbares Metallteil ohne Schutzleiterverbindung anfasst. Er muss unter 0,5 mA liegen. Ein größerer Wert heißt: Das Teil steht unter gefährlicher Spannung und ist nicht sicher zu berühren.',
    { d: 'Der Prüfling steckt in der Netzsteckdose und ist eingeschaltet. Die Prüfspitze liegt an berührbarem Metall, das nicht mit dem Schutzleiter verbunden ist. Drehschalter auf I-ABL, dann START.', s: ['Berührbares leitfähiges Teil', 'Schutzleiterstrom', 'Differenzstrom'], a: 'berührungsstrommessung i-abl' }),
  e('Differenzstrom', 'messen', 'Unterschied zwischen dem Strom im Hinleiter und im Rückleiter. Fließt ein Teil des Stroms auf einem anderen Weg zurück, zum Beispiel über den Schutzleiter oder einen Menschen, entsteht eine Differenz. Er ist eine Messmethode für Schutzleiter- und Berührungsstrom.', { s: ['Schutzleiterstrom (I-ABL)', 'Berührungsstrom'], a: 'differenzstrommessung' }),
  e('Ableitstrom', 'messen', 'Strom, der im Betrieb unbeabsichtigt über die Isolierung zu berührbaren Teilen oder zur Erde abfließt. Ein kleiner Wert ist normal, ein großer weist auf einen Isolationsfehler hin.', { s: ['Schutzleiterstrom (I-ABL)', 'Ersatzableitstrom (I-EA)', 'Berührungsstrom'], a: 'ableitströme' }),

  // ---------- Schutzmaßnahmen ----------
  e('Schutzklasse', 'schutz', 'Einteilung elektrischer Geräte nach der Art des Schutzes vor einem elektrischen Schlag: Schutzklasse I, II oder III. Sie steht auf dem Typenschild und bestimmt, welche Messungen nötig sind und welche Grenzwerte gelten.', { s: ['Schutzklasse I', 'Schutzklasse II', 'Schutzklasse III', 'Typenschild'], a: 'sk schutzklassen' }),
  e('Schutzklasse I', 'schutz', 'Gerät mit Basisisolierung und Schutzleiteranschluss. Berührbare Metallteile sind mit dem Schutzleiter verbunden. Erkennbar am Schutzkontaktstecker oder an einem Erdungszeichen am Gerät.', { s: ['Schutzleiter', 'Isolierung', 'Schutzkontaktstecker'], a: 'sk 1 sk i' }),
  e('Schutzklasse II', 'schutz', 'Gerät mit Schutzisolierung (doppelte oder verstärkte Isolierung) ohne Schutzleiter. Das Symbol sind zwei ineinander liegende Quadrate. Üblich ist ein flacher Eurostecker.', { s: ['Isolierung', 'Eurostecker'], a: 'sk 2 sk ii schutzisolierung doppelte isolierung' }),
  e('Schutzklasse III', 'schutz', 'Gerät, das nur mit Schutzkleinspannung betrieben wird. Es hat keinen Schutzleiter. Das Symbol ist eine Raute mit römischer III. Ein Netzteil erzeugt die ungefährliche Spannung aus der Netzspannung.', { s: ['Schutzkleinspannung', 'Netzteil', 'Hohlstecker'], a: 'sk 3 sk iii' }),
  e('Schutzkleinspannung', 'schutz', 'Niedrige Spannung, die auch bei Berührung nicht gefährlich wird: höchstens 50 V Wechselspannung oder 120 V Gleichspannung. Sie wird sicher getrennt vom Netz erzeugt.', { s: ['Schutzklasse III', 'Netzteil'], a: 'selv kleinspannung' }),
  e('Schutzart (IP)', 'schutz',
    'Angabe, wie gut das Gehäuse gegen Eindringen von Fremdkörpern und Wasser schützt. Die erste Ziffer steht für Berührungs- und Staubschutz, die zweite für Wasserschutz. IP 20 schützt vor festen Fremdkörpern ab 12,5 mm Durchmesser, aber nicht vor Wasser. IP 65 ist staubdicht und strahlwassergeschützt.',
    { s: ['Typenschild'], a: 'ip code ip20 ip65 schutzarten' }),
  v('IP', 'Schutzart (IP)'),
  e('Schutzleiter (PE)', 'schutz', 'Grün-gelbe Leitung, die berührbare Metallteile eines Geräts mit der Erde verbindet. Bei einem Isolationsfehler leitet er den Fehlerstrom ab, sodass die Sicherung auslöst und das Gehäuse nicht gefährlich wird.', { s: ['Schutzkontakt', 'Schutzleiterwiderstand (R-PE)', 'Schutzklasse I'], a: 'pe erdung erde schutzleiterverbindung' }),
  v('PE', 'Schutzleiter (PE)'),
  e('Schutzkontakt', 'schutz', 'Kontakt für den Schutzleiter am Stecker und in der Steckdose. Beim Schutzkontaktstecker sind es die seitlichen Metallbügel. Er stellt die Schutzleiterverbindung zum Gerät her.', { s: ['Schutzleiter (PE)', 'Schutzkontaktstecker'], a: 'schuko kontakt' }),
  e('Erdungszeichen', 'schutz', 'Symbol mit einem senkrechten Strich und drei waagerechten Strichen, die nach unten kürzer werden. Es markiert den Anschlusspunkt des Schutzleiters am Gerät.', { s: ['Erdungsschraube', 'Schutzleiter (PE)'], a: 'erdungssymbol erdungszeichen-plakette' }),
  e('Erdungsschraube', 'schutz', 'Blanke Schraube am Gerät, an der der Schutzleiter angeschlossen ist. Sie ist eine gute Stelle für die Prüfspitze bei der Messung des Schutzleiterwiderstands.', { s: ['Erdungszeichen', 'Schutzleiterwiderstand (R-PE)'] }),
  e('Isolierung', 'schutz', 'Nichtleitende Hülle, die spannungsführende Teile von berührbaren Teilen trennt. Die Basisisolierung ist die erste Schutzschicht. Bei Schutzklasse II kommt eine zweite hinzu.', { s: ['Isolationswiderstand (R-ISO)', 'Schutzklasse II'], a: 'isolation isolator basisisolierung schutzisolierung' }),
  e('Leitfähig', 'schutz', 'Ein Stoff ist leitfähig, wenn er elektrischen Strom leitet, zum Beispiel Metall. Kunststoff, Glas und Lack leiten nicht und isolieren.', { s: ['Berührbares leitfähiges Teil', 'Isolierung'], a: 'nicht leitfähig leiter nichtleiter lackiert lack kunststoff glas' }),
  e('Berührbares leitfähiges Teil', 'schutz', 'Metallteil, das man anfassen kann, zum Beispiel Gehäuse, Gitter, Griff oder Montagebügel. Ist es mit dem Schutzleiter verbunden, wird daran der Schutzleiterwiderstand gemessen. Ist es nicht verbunden, wird daran der Berührungsstrom gemessen.', { s: ['Prüfspitze', 'Berührungsstrom', 'Schutzleiterwiderstand (R-PE)'], a: 'metallteil gehäuse montagebügel' }),

  // ---------- Geräte und Bauteile ----------
  e('Moving Head', 'geraet', 'Scheinwerfer, dessen Kopf motorisch gedreht und geneigt wird. So lässt sich der Lichtstrahl während der Veranstaltung bewegen. Er wird über DMX gesteuert.', { s: ['DMX', 'powerCON'], a: 'movinghead spot kopf' }),
  e('PAR-Scheinwerfer', 'geraet', 'Einfacher Scheinwerfer mit Reflektorlampe in einer Blechkanne. PAR steht für Parabolic Aluminized Reflector. Bei der Größe PAR 64 hat der Reflektor 8 Zoll Durchmesser.', { s: ['Leuchtmittel'], a: 'par par64 par 64 kanne' }),
  e('LED-Fluter', 'geraet', 'Scheinwerfer mit LED-Modul, der eine Fläche breit und gleichmäßig ausleuchtet. Er wird am Montagebügel aufgehängt oder aufgestellt.', { s: ['Montagebügel', 'Schutzart (IP)'], a: 'fluter led' }),
  e('Hazer', 'geraet', 'Maschine, die feinen und lange stehenden Dunst erzeugt, damit Lichtstrahlen sichtbar werden. Der Dunst entsteht aus einem Fluid im Tank. Der Hazer im Spiel hat ein Startrelais.', { s: ['Startrelais', 'DMX'], a: 'nebel nebelmaschine fluid' }),
  e('Aktivlautsprecher', 'geraet', 'Lautsprecher mit eingebautem Verstärker. Er hat einen eigenen Netzanschluss und wird deshalb als Gerät mit Netzspannung geprüft.', { s: ['Netzspannung'], a: 'lautsprecher pa verstärker' }),
  e('Ladestation', 'geraet', 'Gerät, in dem Akkus geladen werden. Sie wird hier über ein externes Netzteil mit 12 V Gleichspannung versorgt.', { s: ['Netzteil', 'Schutzklasse III', 'Akku-Uplight'], a: 'upcharge laden' }),
  e('Akku-Uplight', 'geraet', 'Batteriebetriebener Scheinwerfer, der von unten anstrahlt. Er wird in der Ladestation geladen und selbst nicht mitgeprüft.', { s: ['Ladestation'], a: 'uplights akkuscheinwerfer' }),
  e('Netzteil', 'geraet', 'Gerät, das aus der Netzspannung eine niedrige Spannung für ein anderes Gerät erzeugt, zum Beispiel 12 V Gleichspannung. Bei Schutzklasse III sorgt es für die Trennung vom Netz.', { s: ['Schutzkleinspannung', 'Gleichspannung (DC)'], a: 'steckernetzteil transformator' }),
  e('Netzschalter', 'geraet', 'Schalter, der das Gerät ein- und ausschaltet. Bei ausgeschaltetem Kippschalter werden Teile hinter dem Schalter von der Isolationsmessung nicht erfasst. Deshalb wird bei Geräten mit Schalter eingeschaltet gemessen.', { s: ['Kippschalter', 'Soft-Touch-Taster'], a: 'schalter ein aus' }),
  e('Kippschalter', 'geraet', 'Schalter mit Hebel, der in zwei feste Stellungen kippt: Ein und Aus.', { s: ['Netzschalter'] }),
  e('Soft-Touch-Taster', 'geraet', 'Elektronischer Taster, der nur kurz gedrückt wird. Das Gerät schaltet dann über ein Relais ein und aus. Ohne Netzspannung bewirkt er nichts.', { s: ['Startrelais', 'Netzschalter'], a: 'taster' }),
  e('Typenschild', 'geraet', 'Schild am Gerät mit Herstellerangaben und Nennwerten wie Spannung, Leistung und Frequenz. Dort stehen auch Schutzklasse und Schutzart. Es muss vollständig und lesbar sein.', { s: ['Schutzklasse', 'Schutzart (IP)', 'Nennspannung'], a: 'typenschilder warnhinweise kennzeichnung' }),
  e('DMX', 'geraet', 'Steuersignal der Lichttechnik, mit dem Scheinwerfer und Effektgeräte über ein Datenkabel angesprochen werden. Es führt keine Netzspannung.', { a: 'dmx512 dmx-buchse' }),
  e('Leuchtmittel', 'geraet', 'Teil eines Scheinwerfers, das das Licht erzeugt, zum Beispiel Lampe oder LED-Modul.', { s: ['PAR-Scheinwerfer', 'LED-Fluter'], a: 'lampe led' }),
  e('Montagebügel', 'geraet', 'Metallbügel, an dem ein Scheinwerfer befestigt wird. Er ist oft nicht mit dem Schutzleiter verbunden und gilt dann als berührbares leitfähiges Teil.', { s: ['Berührbares leitfähiges Teil', 'Berührungsstrom'], a: 'bügel halterung' }),

  // ---------- Stecker und Leitungen ----------
  e('Netzstecker', 'stecker', 'Stecker am Ende der Anschlussleitung, mit dem das Gerät an die Netzsteckdose angeschlossen wird.', { s: ['Schutzkontaktstecker', 'Eurostecker', 'Hohlstecker'], a: 'stecker' }),
  e('Schutzkontaktstecker', 'stecker', 'Netzstecker mit zwei Stiften und seitlichen Schutzkontakten. Er gehört zu Geräten der Schutzklasse I.', { s: ['Schutzkontakt', 'Schutzklasse I'], a: 'schuko schukostecker' }),
  e('Eurostecker', 'stecker', 'Flacher Netzstecker mit zwei Stiften und ohne Schutzkontakt. Er gehört zu Geräten der Schutzklasse II mit geringer Leistung.', { s: ['Schutzklasse II'], a: 'euro flachstecker' }),
  e('Hohlstecker', 'stecker', 'Runder Stecker für Kleinspannung. Er passt nicht in eine Netzsteckdose. Geräte damit gehören meist zur Schutzklasse III.', { s: ['Schutzklasse III', 'Prüfadapter'], a: 'dc stecker rundstecker' }),
  e('Kaltgerätebuchse', 'stecker', 'Dreipolige Gerätebuchse für ein abnehmbares Netzkabel. Zwei Kontakte führen die Spannung, der dritte ist der Schutzleiter.', { s: ['Geräteanschlussleitung', 'Schutzleiter (PE)'], a: 'kaltgerät gerätebuchse iec' }),
  e('powerCON', 'stecker', 'Verriegelnder Netzsteckverbinder aus der Veranstaltungstechnik. Er rastet ein und lässt sich nicht aus Versehen herausziehen. Die Ausführung mit Schutzkontakt gehört zur Schutzklasse I.', { s: ['Moving Head', 'Steckvorrichtung'], a: 'power con neutrik' }),
  e('Zugentlastung', 'stecker', 'Klemmung, die den Zug auf die Leitung abfängt, damit er nicht an den Anschlussklemmen im Stecker oder Gerät zerrt. Ist sie herausgerutscht, sind die Adern gefährdet und die Sichtprüfung ist n.i.O.', { s: ['Knickschutz', 'Sichtprüfung', 'Ader'], a: 'biegeschutz' }),
  e('Knickschutz', 'stecker', 'Tülle am Stecker oder Gerät, die verhindert, dass die Leitung direkt an der Austrittsstelle abknickt und bricht.', { s: ['Zugentlastung'], a: 'biegeschutz tülle' }),
  e('Kabelverschraubung', 'stecker', 'Durchführung, die eine Leitung zugentlastet und dicht in ein Gehäuse führt.', { s: ['Zugentlastung'] }),
  e('Ader', 'stecker', 'Einzelner Leiter in einer Leitung mit eigener Isolierung. Braun oder schwarz ist der Außenleiter (L), blau der Neutralleiter (N) und grün-gelb der Schutzleiter (PE). Liegen Adern frei, fehlt die Zugentlastung.', { s: ['Schutzleiter (PE)', 'Zugentlastung'], a: 'adern einzeladern leiter außenleiter neutralleiter' }),
  e('Anschlussleitung', 'stecker', 'Leitung, mit der ein Gerät an das Netz angeschlossen wird. Leitung und Stecker werden bei der Sichtprüfung beurteilt. Ihre Länge steht im Protokoll und beeinflusst den Grenzwert des Schutzleiterwiderstands.', { s: ['Geräteanschlussleitung', 'Netzstecker', 'Schutzleiterwiderstand (R-PE)'], a: 'anschlussleitungen kabel netzkabel leitung' }),

  // ---------- Grundlagen ----------
  e('Netzspannung', 'grund', 'Spannung des öffentlichen Stromnetzes. In Deutschland sind es 230 V Wechselspannung mit 50 Hz.', { s: ['Wechselspannung (AC)', 'Nennspannung'], a: '230 v steckdose' }),
  e('Nennspannung', 'grund', 'Spannung, für die ein Gerät gebaut ist und bei der es bestimmungsgemäß arbeitet. Sie steht auf dem Typenschild.', { s: ['Netzspannung', 'Typenschild'], a: 'spannung typenschild' }),
  e('Nennstrom', 'grund', 'Strom, den ein Gerät bei Nennspannung und Nennleistung aufnimmt. Er steht auf dem Typenschild.', { s: ['Nennleistung', 'Ampere'] }),
  e('Nennleistung', 'grund', 'Leistung, die ein Gerät im Betrieb aufnimmt. Sie steht auf dem Typenschild in Watt. Bei Geräten ab 3,5 kW gilt für den Ersatzableitstrom ein anderer Grenzwert.', { s: ['Watt', 'Ersatzableitstrom (I-EA)'], a: 'leistung' }),
  e('Frequenz', 'grund', 'Anzahl der Schwingungen pro Sekunde einer Wechselspannung. Das Stromnetz hat 50 Hz. Bei Gleichspannung gibt es keine Frequenz.', { s: ['Hertz', 'Wechselspannung (AC)'] }),
  e('Wechselspannung (AC)', 'grund', 'Spannung, die ihre Richtung ständig wechselt. Das Stromnetz liefert Wechselspannung. Auf Typenschildern steht dafür V~ oder AC.', { s: ['Gleichspannung (DC)', 'Frequenz'], a: 'ac wechselstrom v~' }),
  e('Gleichspannung (DC)', 'grund', 'Spannung mit gleichbleibender Richtung, zum Beispiel von Akkus und Netzteilen. Auf Typenschildern steht dafür DC, zum Beispiel 12 V DC.', { s: ['Wechselspannung (AC)', 'Netzteil'], a: 'dc gleichstrom' }),
  e('Spannung', 'grund', 'Antrieb des elektrischen Stroms. Sie wird in Volt gemessen.', { s: ['Volt', 'Stromstärke'] }),
  e('Stromstärke', 'grund', 'Menge der elektrischen Ladung, die pro Sekunde durch einen Leiter fließt. Sie wird in Ampere gemessen.', { s: ['Ampere', 'Milliampere'], a: 'strom' }),
  e('Widerstand', 'grund', 'Maß dafür, wie stark ein Bauteil den Stromfluss hemmt. Er wird in Ohm gemessen.', { s: ['Ohm', 'Megaohm'] }),
  e('Volt (V)', 'grund', 'Einheit der elektrischen Spannung.', { s: ['Spannung'], a: 'v' }),
  e('Ampere (A)', 'grund', 'Einheit der Stromstärke.', { s: ['Stromstärke', 'Milliampere'], a: 'a' }),
  e('Milliampere (mA)', 'grund', 'Tausendstel Ampere. Die Ströme bei der Gerätprüfung werden in mA gemessen. Schon wenige Milliampere durch den Körper sind spürbar.', { s: ['Ampere (A)'], a: 'ma' }),
  e('Ohm (Ω)', 'grund', 'Einheit des elektrischen Widerstands. Der Schutzleiterwiderstand wird in Ohm angegeben.', { s: ['Widerstand', 'Megaohm'], a: 'ω' }),
  e('Megaohm (MΩ)', 'grund', 'Eine Million Ohm. Der Isolationswiderstand wird in Megaohm angegeben.', { s: ['Ohm (Ω)', 'Isolationswiderstand (R-ISO)'], a: 'mω mohm' }),
  e('Watt (W)', 'grund', 'Einheit der Leistung. Ein Kilowatt (kW) sind 1000 Watt.', { s: ['Nennleistung'], a: 'w kw kilowatt' }),
  e('Hertz (Hz)', 'grund', 'Einheit der Frequenz. 50 Hz bedeuten 50 Schwingungen pro Sekunde.', { s: ['Frequenz'], a: 'hz' }),
];

// ---------- Aufbereitung ----------
const norm = (s) => String(s).toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const erster = (n) => { const b = norm(n).replace(/[^a-z0-9]/g, '').charAt(0).toUpperCase(); return /[A-Z]/.test(b) ? b : '#'; };
const nachName = new Map(EINTRAEGE.map(x => [x.n, x]));
// Kurzform ohne Klammerzusatz zeigt ebenfalls auf den Eintrag (zum Beispiel „Ohm“ auf „Ohm (Ω)“)
for (const x of EINTRAEGE) { const kurz = x.n.replace(/ \(.*\)$/, ''); if (kurz !== x.n && !nachName.has(kurz)) nachName.set(kurz, x); }
for (const x of EINTRAEGE) {
  if (x.verweis) { const z = nachName.get(x.verweis); x.k = z ? z.k : 'grund'; x.suche = norm(x.n + ' ' + x.verweis); }
  else x.suche = norm(x.n + ' ' + (x.a || '') + ' ' + x.t + ' ' + (x.d || '') + ' ' + (x.hLabel || ''));
  x.name = norm(x.n);
  x.id = 'gl-' + norm(x.n).replace(/[^a-z0-9]+/g, '-');
}
EINTRAEGE.sort((a, b) => a.name.localeCompare(b.name, 'de'));

const CSS = `
#ebene.gl{background:rgba(20,10,0,.55)}
#ebene.gl .karte{position:relative;display:flex;flex-direction:column;height:min(92vh,980px);max-width:1180px;overflow:hidden;padding:14px 14px 18px;border:0;border-radius:14px 14px 10px 10px;
  background:linear-gradient(#6b4528,#4d2f19);box-shadow:0 10px 40px rgba(0,0,0,.6),inset 0 0 0 2px #2e1b0c,inset 0 0 0 5px #8a5e38}
#ebene.gl #ebeneInhalt{flex:1;min-height:0;display:flex}
#ebene.gl button.zu{position:absolute;right:26px;top:22px;float:none;z-index:5;background:#e8dcc0;color:#4d2f19;border:1px solid #b79a6a;font-family:Georgia,serif}
.gl{flex:1;min-width:0;display:flex;flex-direction:column;border-radius:6px;overflow:hidden;color:#2b2218;font-family:Georgia,"Times New Roman",serif;
  background:#f5ecd6;box-shadow:0 0 0 1px #b79a6a,0 3px 0 #e2d4b0,0 6px 0 #cdbb92}
.gl-kopf{padding:14px 150px 10px 26px;border-bottom:2px solid #c9b88e;background:linear-gradient(#f9f2df,#f1e6c9);position:relative}
.gl-kopf::after{content:"";position:absolute;right:104px;top:-2px;width:22px;height:64px;background:#a4262c;clip-path:polygon(0 0,100% 0,100% 100%,50% 80%,0 100%);box-shadow:2px 2px 4px rgba(0,0,0,.25)}
.gl-titel{margin:0;font-size:30px;letter-spacing:.5px;color:#4d2f19;font-weight:600}
.gl-unter{font-size:13.5px;color:#6b5a43;font-style:italic;margin:2px 0 10px}
.gl-zeile{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.gl-such{flex:1 1 260px;display:flex;align-items:center;gap:8px;background:#fffdf6;border:1px solid #b79a6a;border-radius:20px;padding:5px 14px;box-shadow:inset 0 1px 3px rgba(0,0,0,.15)}
.gl-such input{flex:1;border:0;background:transparent;font:16px Georgia,serif;color:#2b2218;outline:0;min-width:0}
#ebene .gl-such button,#ebene .gl button{background:#e8dcc0;color:#4d2f19;border:1px solid #b79a6a;border-radius:14px;padding:3px 11px;font:13px Georgia,serif;cursor:pointer}
#ebene .gl button:hover{background:#dccb9f}
#ebene .gl button.an{background:#6b4528;color:#fff6e0;border-color:#4d2f19}
.gl-zahl{font-size:13px;color:#6b5a43}
.gl-kat{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.gl-reg{display:flex;gap:2px;flex-wrap:wrap;margin-top:8px}
#ebene .gl-reg button{padding:1px 7px;border-radius:4px;font-size:13px;min-width:22px}
#ebene .gl-reg button.leer{opacity:.3;cursor:default}
.gl-seiten{flex:1;overflow:auto;padding:6px 26px 26px;position:relative;
  background:linear-gradient(90deg,rgba(120,90,40,0) 0,rgba(120,90,40,.10) 48.6%,rgba(120,90,40,.34) 50%,rgba(120,90,40,.10) 51.4%,rgba(120,90,40,0) 100%),repeating-linear-gradient(#f5ecd6,#f5ecd6 31px,#efe3c5 32px)}
.gl-gruppe h3{margin:18px 0 6px;font-size:34px;line-height:1;color:#a4262c;font-weight:500;border-bottom:1px solid #c9b88e;padding-bottom:2px;column-span:all}
.gl-spalten{column-count:2;column-gap:56px}
.gl-e{break-inside:avoid;margin:0 0 6px;border-bottom:1px dotted #c9b88e}
.gl-e>summary{cursor:pointer;list-style:none;padding:6px 4px;font-size:17px;color:#33220f;font-weight:600;display:flex;gap:8px;align-items:baseline}
.gl-e>summary::-webkit-details-marker{display:none}
.gl-e>summary::before{content:"\\25B8";color:#a4262c;font-size:14px;transition:transform .15s;flex:none}
.gl-e[open]>summary::before{transform:rotate(90deg)}
.gl-e>summary:hover{background:rgba(164,38,44,.07)}
.gl-k{margin-left:auto;font-size:11px;font-weight:400;font-style:italic;color:#8a7757;white-space:nowrap}
.gl-text{padding:2px 6px 10px 22px;font-size:15px;line-height:1.5}
.gl-text p{margin:0 0 6px}
.gl-d{margin:6px 0 4px;border:1px solid #c9b88e;border-radius:5px;background:#fffbee}
.gl-d>summary{cursor:pointer;padding:4px 10px;font-size:14px;font-style:italic;color:#6b4528}
.gl-d>div{padding:2px 10px 8px;font-size:14.5px;line-height:1.45}
.gl-siehe{font-size:13.5px;color:#6b5a43;margin-top:6px}
.gl-siehe a{color:#a4262c;cursor:pointer;text-decoration:underline dotted;margin-right:8px;white-space:nowrap}
.gl-verweis{break-inside:avoid;padding:5px 4px 5px 22px;font-size:15px;border-bottom:1px dotted #c9b88e}
.gl-verweis b{font-weight:600}
.gl-verweis a{color:#a4262c;cursor:pointer;text-decoration:underline dotted}
.gl-tab{border-collapse:collapse;font-size:13px;margin-top:4px;width:100%}
.gl-tab th,.gl-tab td{border:1px solid #c9b88e;padding:3px 6px;text-align:left;vertical-align:top}
.gl-tab th{background:#efe3c5;font-weight:600}
.gl mark{background:#ffe08a;color:inherit;padding:0 1px;border-radius:2px}
.gl-e.blink,.gl-verweis.blink{animation:glBlink 1.4s ease-out}
@keyframes glBlink{0%{background:#ffd966}100%{background:transparent}}
.gl-leer{padding:30px 10px;text-align:center;color:#6b5a43;font-style:italic}
@media (max-width:820px){.gl-spalten{column-count:1}.gl-kopf{padding-right:90px}.gl-kopf::after{right:50px}.gl-titel{font-size:24px}
  .gl-seiten{padding:4px 12px 20px;background:repeating-linear-gradient(#f5ecd6,#f5ecd6 31px,#efe3c5 32px)}}
`;

function stilEinbauen() {
  if (document.getElementById('gl-css')) return;
  const st = document.createElement('style'); st.id = 'gl-css'; st.textContent = CSS; document.head.appendChild(st);
}

function hebe(text, woerter) {
  const t = esc(text);
  if (!woerter.length) return t;
  // Treffer markieren (ohne Umlautfaltung im Text selbst: einfache Suche über normalisierte Position)
  const n = norm(text);
  const spannen = [];
  for (const w of woerter) { let i = n.indexOf(w); while (i >= 0) { spannen.push([i, i + w.length]); i = n.indexOf(w, i + w.length); } }
  if (!spannen.length) return t;
  spannen.sort((a, b) => a[0] - b[0]);
  const zu = []; for (const s of spannen) { const l = zu[zu.length - 1]; if (l && s[0] <= l[1]) l[1] = Math.max(l[1], s[1]); else zu.push([...s]); }
  // norm() ändert die Länge nur bei ß; dann bleibt es bei der unmarkierten Anzeige
  if (n.length !== text.length) return t;
  let aus = '', pos = 0;
  for (const [a, b] of zu) { aus += esc(text.slice(pos, a)) + '<mark>' + esc(text.slice(a, b)) + '</mark>'; pos = b; }
  return aus + esc(text.slice(pos));
}

function baue() {
  const el = document.createElement('div');
  el.className = 'gl'; el.dataset.art = 'glossar';
  const buchstaben = [...new Set(EINTRAEGE.map(x => erster(x.n)))].sort();
  el.innerHTML = `
    <div class="gl-kopf">
      <h2 class="gl-titel">Glossar</h2>
      <div class="gl-unter">Fachbegriffe aus der Prüfhalle zum Nachschlagen</div>
      <div class="gl-zeile">
        <label class="gl-such"><span>Suche</span><input type="text" class="q" placeholder="Begriff oder Stichwort" autocomplete="off" spellcheck="false"><button type="button" class="weg" style="display:none">Leeren</button></label>
        <button type="button" class="auf">Alle aufklappen</button><button type="button" class="zu2">Alle zuklappen</button>
        <span class="gl-zahl"></span>
      </div>
      <div class="gl-kat"></div>
      <div class="gl-reg"></div>
    </div>
    <div class="gl-seiten"></div>`;
  const q = el.querySelector('.q'), seiten = el.querySelector('.gl-seiten'), zahl = el.querySelector('.gl-zahl');
  const katBox = el.querySelector('.gl-kat'), reg = el.querySelector('.gl-reg'), weg = el.querySelector('.weg');
  const st = { kat: '' };

  katBox.innerHTML = '<button type="button" data-k="" class="an">Alle Bereiche</button>' + Object.entries(KAT).map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`).join('');
  katBox.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; st.kat = b.dataset.k; katBox.querySelectorAll('button').forEach(x => x.classList.toggle('an', x === b)); zeichne(); seiten.scrollTop = 0; };

  const regelBtn = {};
  for (const b of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')) {
    const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = b; regelBtn[b] = bt; reg.appendChild(bt);
    bt.onclick = () => { const z = seiten.querySelector('[data-b="' + b + '"]'); if (z) seiten.scrollTo({ top: z.offsetTop - seiten.offsetTop - 4, behavior: 'smooth' }); };
  }

  function eintragHtml(x, woerter) {
    if (x.verweis) return `<div class="gl-verweis" id="${x.id}"><b>${hebe(x.n, woerter)}</b>, siehe <a data-ziel="${esc(x.verweis)}">${esc(x.verweis)}</a></div>`;
    const siehe = (x.s || []).filter(n => nachName.has(n));
    return `<details class="gl-e" id="${x.id}"><summary>${hebe(x.n, woerter)}<span class="gl-k">${KAT[x.k]}</span></summary>
      <div class="gl-text"><p>${hebe(x.t, woerter)}</p>
      ${x.h ? `<details class="gl-d"><summary>${esc(x.hLabel || 'Mehr')}</summary><div>${x.h}</div></details>` : ''}
      ${x.d ? `<details class="gl-d"><summary>Durchführung der Messung</summary><div>${hebe(x.d, woerter)}</div></details>` : ''}
      ${siehe.length ? `<div class="gl-siehe">Siehe auch: ${siehe.map(n => `<a data-ziel="${esc(n)}">${esc(n)}</a>`).join('')}</div>` : ''}</div></details>`;
  }

  function zeichne() {
    const woerter = norm(q.value).split(/\s+/).filter(Boolean);
    weg.style.display = q.value ? '' : 'none';
    let liste = EINTRAEGE.filter(x => (!st.kat || x.k === st.kat) && woerter.every(w => x.suche.includes(w)));
    zahl.textContent = liste.length + (liste.length === 1 ? ' Begriff' : ' Begriffe');
    for (const [b, bt] of Object.entries(regelBtn)) bt.classList.toggle('leer', !liste.some(x => erster(x.n) === b));
    if (!liste.length) { seiten.innerHTML = '<div class="gl-leer">Dazu gibt es keinen Eintrag. Versuche einen anderen Suchbegriff.</div>'; return; }
    if (woerter.length) {
      // Treffer im Namen zuerst, dann Treffer in der Erklärung
      const rang = (x) => woerter.every(w => x.name.includes(w)) ? (x.name.startsWith(woerter[0]) ? 0 : 1) : 2;
      liste = liste.slice().sort((a, b) => rang(a) - rang(b) || a.name.localeCompare(b.name, 'de'));
      seiten.innerHTML = '<div class="gl-spalten">' + liste.map(x => eintragHtml(x, woerter)).join('') + '</div>';
      if (liste.length <= 5) seiten.querySelectorAll('details.gl-e').forEach(d => { d.open = true; });
    } else {
      let aus = '', b = '';
      for (const x of liste) {
        const f = erster(x.n);
        if (f !== b) { if (b) aus += '</div></div>'; b = f; aus += `<div class="gl-gruppe" data-b="${f}"><h3>${f}</h3><div class="gl-spalten">`; }
        aus += eintragHtml(x, []);
      }
      seiten.innerHTML = aus + '</div></div>';
    }
  }

  function springeZu(name) {
    const ziel = nachName.get(name);
    if (!ziel) return;
    if (st.kat && ziel.k !== st.kat) { st.kat = ''; katBox.querySelectorAll('button').forEach((x, i) => x.classList.toggle('an', i === 0)); }
    q.value = ''; zeichne();
    const d = seiten.querySelector('#' + ziel.id);
    if (!d) return;
    if (d.tagName === 'DETAILS') d.open = true;
    d.scrollIntoView({ block: 'center', behavior: 'smooth' });
    d.classList.remove('blink'); void d.offsetWidth; d.classList.add('blink');
  }
  seiten.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[data-ziel]');
    if (!a) return;
    ev.preventDefault();
    // Verweis auf einen Begriff mit Zusatz in Klammern, wenn der Name so nicht vorkommt
    springeZu(a.dataset.ziel);
  });
  q.addEventListener('input', () => { zeichne(); seiten.scrollTop = 0; });
  weg.onclick = () => { q.value = ''; zeichne(); q.focus(); };
  el.querySelector('.auf').onclick = () => seiten.querySelectorAll('details.gl-e').forEach(d => { d.open = true; });
  el.querySelector('.zu2').onclick = () => seiten.querySelectorAll('details').forEach(d => { d.open = false; });
  zeichne();
  return el;
}

// Öffnet das Glossar als Ebene (liegt über Fenstern, die schon offen sind). War ein anderes Fenster in der Ebene offen, kommt es beim Schließen zurück.
function oeffne(ctx) {
  stilEinbauen();
  const vorher = ctx.ebeneOffen() ? document.querySelector('#ebeneInhalt > :not([data-art="glossar"])') : null;
  const ebene = document.getElementById('ebene');
  ctx.zeigeEbene(baue(), () => { ebene.classList.remove('gl'); if (vorher) ctx.zeigeEbene(vorher); });
  ebene.classList.add('gl');
}
const istOffen = (ctx) => ctx.ebeneOffen() && !!document.querySelector('#ebeneInhalt > [data-art="glossar"]');

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { glossar: { oeffne, istOffen, EINTRAEGE, KAT } });
})();
