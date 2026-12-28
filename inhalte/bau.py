"""Erzeugt die Beispielinhalte. python3 inhalte/bau.py
HumanMed, Chemie und das gemeinsame Regal (colab-knowledge-graph, buecher/) müssen auf neuestem Stand neben diesem Projekt liegen, sonst bricht es ab.
Ob danach alles zusammenpasst, sagt python3 tests/bezuege.py."""
import json, math, os, re, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def nachbar(projekt, pfad):   # still überspringen hieße: Die Listen veralten, und keiner merkt es
    if os.path.exists(f'../../{projekt}/{pfad}'): return f'../../{projekt}/{pfad}'
    sys.exit(f'Es fehlt ../{projekt}/{pfad}. Bitte HolgerBuick/{projekt} neben diesen Ordner holen.')
H = nachbar('humanmed', 'modelle/verweise.json')
L = nachbar('colab-knowledge-graph', 'buecher/')
BUECHER = {d['file'][:-5]: d for d in json.load(open(L + 'index.json'))['datasets']}
def schreibe(datei, **d): json.dump(d, open(datei, 'w'), ensure_ascii=False, separators=(',', ':'))
def v(i, von, nach, name, art=None): return {'id': i, 'von': von, 'nach': nach, 'name': name, **({'art': art} if art else {})}

# ---- Elemente: Symbol Name Atommasse (gerundet; bei nur radioaktiven die Massenzahl eines langlebigen Isotops)
E = '''H Wasserstoff 1.008|He Helium 4.0026|Li Lithium 6.94|Be Beryllium 9.0122|B Bor 10.81|C Kohlenstoff 12.011|N Stickstoff 14.007|O Sauerstoff 15.999|F Fluor 18.998|Ne Neon 20.180|Na Natrium 22.990|Mg Magnesium 24.305|Al Aluminium 26.982|Si Silicium 28.085|P Phosphor 30.974|S Schwefel 32.06|Cl Chlor 35.45|Ar Argon 39.95|K Kalium 39.098|Ca Calcium 40.078|Sc Scandium 44.956|Ti Titan 47.867|V Vanadium 50.942|Cr Chrom 51.996|Mn Mangan 54.938|Fe Eisen 55.845|Co Cobalt 58.933|Ni Nickel 58.693|Cu Kupfer 63.546|Zn Zink 65.38|Ga Gallium 69.723|Ge Germanium 72.630|As Arsen 74.922|Se Selen 78.971|Br Brom 79.904|Kr Krypton 83.798|Rb Rubidium 85.468|Sr Strontium 87.62|Y Yttrium 88.906|Zr Zirconium 91.224|Nb Niob 92.906|Mo Molybdän 95.95|Tc Technetium 98|Ru Ruthenium 101.07|Rh Rhodium 102.91|Pd Palladium 106.42|Ag Silber 107.87|Cd Cadmium 112.41|In Indium 114.82|Sn Zinn 118.71|Sb Antimon 121.76|Te Tellur 127.60|I Iod 126.90|Xe Xenon 131.29|Cs Caesium 132.91|Ba Barium 137.33|La Lanthan 138.91|Ce Cer 140.12|Pr Praseodym 140.91|Nd Neodym 144.24|Pm Promethium 145|Sm Samarium 150.36|Eu Europium 151.96|Gd Gadolinium 157.25|Tb Terbium 158.93|Dy Dysprosium 162.50|Ho Holmium 164.93|Er Erbium 167.26|Tm Thulium 168.93|Yb Ytterbium 173.05|Lu Lutetium 174.97|Hf Hafnium 178.49|Ta Tantal 180.95|W Wolfram 183.84|Re Rhenium 186.21|Os Osmium 190.23|Ir Iridium 192.22|Pt Platin 195.08|Au Gold 196.97|Hg Quecksilber 200.59|Tl Thallium 204.38|Pb Blei 207.2|Bi Bismut 208.98|Po Polonium 209|At Astat 210|Rn Radon 222|Fr Francium 223|Ra Radium 226|Ac Actinium 227|Th Thorium 232.04|Pa Protactinium 231.04|U Uran 238.03|Np Neptunium 237|Pu Plutonium 244|Am Americium 243|Cm Curium 247|Bk Berkelium 247|Cf Californium 251|Es Einsteinium 252|Fm Fermium 257|Md Mendelevium 258|No Nobelium 259|Lr Lawrencium 262|Rf Rutherfordium 267|Db Dubnium 268|Sg Seaborgium 269|Bh Bohrium 270|Hs Hassium 269|Mt Meitnerium 278|Ds Darmstadtium 281|Rg Roentgenium 282|Cn Copernicium 285|Nh Nihonium 286|Fl Flerovium 289|Mc Moscovium 290|Lv Livermorium 293|Ts Tenness 294|Og Oganesson 294'''
TEXT = {'H':'Das leichteste und häufigste Element im Weltall. Steckt in Wasser und in allen Stoffen des Lebens.','C':'Grundgerüst aller Stoffe des Lebens.','N':'Hauptbestandteil der Luft und Baustein der Eiweiße.','O':'Wird zum Atmen und zum Verbrennen gebraucht. Etwa ein Fünftel der Luft.','Na':'Bestandteil von Kochsalz. Im Körper wichtig für Nervensignale und Wasserhaushalt.','P':'Steckt in Knochen, Erbgut und dem Energieträger ATP.','S':'Gelbes Nichtmetall, Bestandteil einiger Eiweiße.','Cl':'Giftiges Gas; als Chlorid Bestandteil von Kochsalz und Magensäure.','K':'Im Inneren der Zellen angereichert, wichtig für Nerven und Herz.','Ca':'Gibt Knochen und Zähnen ihre Härte und löst Muskelbewegung aus.','Fe':'Wichtigstes Gebrauchsmetall. Bindet im roten Blutfarbstoff den Sauerstoff.','I':'Wird für die Schilddrüsenhormone gebraucht.','He':'Leichtes Edelgas, füllt Ballons.','Al':'Leichtes Metall, bildet eine schützende Oxidschicht.','Si':'Halbmetall, Grundstoff von Computerchips und Glas.','Cu':'Rötliches Metall, leitet Strom sehr gut.','Au':'Edelmetall, das nicht rostet.','Ag':'Leitet Strom besser als jedes andere Metall.','Hg':'Bei Zimmertemperatur flüssiges Metall, giftig.','Pb':'Schweres, giftiges Metall.','U':'Radioaktives Schwermetall, Brennstoff von Kernkraftwerken.'}
def platz(z):
    if z == 1: return 1, 1
    if z == 2: return 1, 18
    for p, a, n in ((2, 3, 8), (3, 11, 8), (4, 19, 18), (5, 37, 18), (6, 55, 32), (7, 87, 32)):
        if z < a + n:
            i = z - a
            if n == 8: return p, i + 1 if i < 2 else i + 11
            if n == 18: return p, i + 1
            if i < 2: return p, i + 1
            if i < 17: return p + 3, i + 1          # Lanthanoide und Actinoide stehen unten
            return p, i - 13
def klasse(z, sp, ze):
    if ze > 7: return 'Lanthanoid' if ze == 9 else 'Actinoid'
    if z in (1, 6, 7, 8, 15, 16, 34): return 'Nichtmetall'
    if z in (5, 14, 32, 33, 51, 52): return 'Halbmetall'
    if sp == 18: return 'Edelgas'
    if sp == 17: return 'Halogen'
    return 'Alkalimetall' if sp == 1 else 'Erdalkalimetall' if sp == 2 else 'Übergangsmetall' if sp < 13 else 'Metall'
dinge = [{'id': 'elemente/alle', 'name': 'Periodensystem', 'text': 'Alle bekannten chemischen Elemente, geordnet nach der Zahl ihrer Protonen.', 'eigenschaften': {}}]
for z, zeile in enumerate(E.split('|'), 1):
    s, name, m = zeile.split(); p, sp = platz(z); k = klasse(z, sp, p)
    dinge.append({'id': 'elemente/' + s, 'name': name, 'auch': [s], 'teilVon': 'elemente/alle', 'text': TEXT.get(s, f'{k} mit {z} Protonen im Kern.'),
                  'eigenschaften': {'ordnungszahl': z, 'masse': float(m), 'klasse': k, 'kuerzel': s, 'zeile': p, 'spalte': sp}})
assert len(dinge) == 119 and len({(d['eigenschaften'].get('zeile'), d['eigenschaften'].get('spalte')) for d in dinge}) == 119
schreibe('elemente.json', name='Elemente', pakete=[{'id': 'elemente', 'name': 'Chemische Elemente', 'wurzel': 'elemente/alle'}], dinge=dinge,
         merkmale={'ordnungszahl': {'name': 'Ordnungszahl'}, 'masse': {'name': 'Atommasse', 'einheit': 'u'}, 'klasse': {'name': 'Gruppe'}})

# ---- Moleküle: aus dem Modul Chemie (Kennungen sind dort dieselben). Atome sind Dinge mit einer Form, Bindungen sind Verbindungen
C = json.load(open(nachbar('chemie', 'daten/molekuele.json')))
RADIUS = {'H': .32, 'C': .5, 'O': .48, 'N': .49, 'Cl': .62, 'Na': .75, 'S': .6, 'P': .6, 'Fe': .7, 'Co': .7}
dinge = [{'id': 'molekuele/alle', 'name': 'Moleküle', 'text': 'Moleküle und Kristalle aus dem Modul Chemie.', 'eigenschaften': {}}]; verb = []
for m in C['verbindungen']:
    i, kristall = m['id'], m['gruppe'] == 'kristalle'
    dinge.append({'id': 'molekuele/' + i, 'name': m['name'], 'auch': [*m['auch'], m['formel']], 'teilVon': 'molekuele/alle', 'text': m['text'],
                  'eigenschaften': {'formel': m['formel'], 'atome': len(m['atome']), 'kuerzel': m['formel'], 'szene': True}})
    for n, (el, *xyz) in enumerate(m['atome']):
        a = f'molekuele/{i}.{n}'
        dinge.append({'id': a, 'name': C['elemente'][el]['name'] + 'atom', 'teilVon': 'molekuele/' + i, 'eigenschaften': {'form': {'art': 'kugel', 'r': RADIUS[el]}, 'farbe': C['elemente'][el]['farbe'], 'lage': xyz}})
        verb.append(v(f'molekuele/g.{i}.{n}', a, 'elemente/' + el, 'ist ein', 'gleich'))
    for n, (a, b, w) in enumerate(m['bindungen']): verb.append(v(f'molekuele/b.{i}.{n}', f'molekuele/{i}.{a}', f'molekuele/{i}.{b}', 'Nachbar' if kristall else {1: 'Einfachbindung', 2: 'Doppelbindung', 3: 'Dreifachbindung'}[w]) | {'form': 'stab', 'staerke': w, 'gerichtet': False})
schreibe('molekuele.json', name='Moleküle', pakete=[{'id': 'molekuele', 'name': 'Moleküle', 'wurzel': 'molekuele/alle'}], dinge=dinge, verbindungen=verb,
         merkmale={'formel': {'name': 'Formel'}, 'atome': {'name': 'Anzahl Atome'}})
# Was die Seite Chemie zeigen kann (Ansicht „Chemie“): jede Verbindung und jedes ihrer Atome
schreibe('chemie.json', nur={'molekuele': [d['id'].split('/', 1)[1] for d in dinge[1:]]})

# ---- Ein Arbeitsablauf mit Verzweigung und Schleife
S = [('eingang', 'Bestellung geht ein', 'Kunde schickt die Bestellung ab.', 0), ('pruefen', 'Lager prüfen', 'Ist die Ware da?', 5), ('nachbestellen', 'Nachbestellen', 'Beim Lieferanten anfordern.', 2880), ('packen', 'Packen', 'Ware verpacken und beschriften.', 15),
     ('kontrolle', 'Kontrolle', 'Stimmen Inhalt und Adresse?', 3), ('versand', 'Versand', 'Übergabe an den Paketdienst in Hamburg.', 60), ('zugestellt', 'Zugestellt', 'Paket ist beim Kunden.', 0)]
K = [('eingang', 'pruefen', 'dann'), ('pruefen', 'packen', 'Ware da'), ('pruefen', 'nachbestellen', 'Ware fehlt'), ('nachbestellen', 'pruefen', 'Lieferung da'), ('packen', 'kontrolle', 'dann'), ('kontrolle', 'packen', 'Fehler gefunden'), ('kontrolle', 'versand', 'in Ordnung'), ('versand', 'zugestellt', 'dann')]
schreibe('bestellung.json', name='Bestellung', pakete=[{'id': 'bestellung', 'name': 'Ablauf einer Bestellung', 'wurzel': 'bestellung/ablauf'}],
         dinge=[{'id': 'bestellung/ablauf', 'name': 'Ablauf einer Bestellung', 'text': 'Vom Eingang bis zur Zustellung.', 'eigenschaften': {}}] + [{'id': 'bestellung/' + i, 'name': n, 'text': t, 'teilVon': 'bestellung/ablauf', 'eigenschaften': {'dauer': d}} for i, n, t, d in S],
         verbindungen=[v(f'bestellung/v{n}', 'bestellung/' + a, 'bestellung/' + b, t) for n, (a, b, t) in enumerate(K)], merkmale={'dauer': {'name': 'Dauer', 'einheit': 'Minuten'}})

# ---- Orte
O = [('berlin', 'Berlin', 52.52, 13.405, 3.7, 'Hauptstadt Deutschlands.'), ('hamburg', 'Hamburg', 53.551, 9.994, 1.9, 'Hafenstadt an der Elbe.'), ('muenchen', 'München', 48.137, 11.575, 1.5, 'Hauptstadt Bayerns.'), ('koeln', 'Köln', 50.938, 6.96, 1.1, 'Stadt am Rhein mit dem Dom.')]
schreibe('orte.json', name='Orte', pakete=[{'id': 'orte', 'name': 'Städte', 'wurzel': 'orte/alle'}],
         dinge=[{'id': 'orte/alle', 'name': 'Städte', 'text': 'Die vier größten Städte Deutschlands.', 'eigenschaften': {}}] + [{'id': 'orte/' + i, 'name': n, 'text': t, 'teilVon': 'orte/alle', 'eigenschaften': {'breite': b, 'laenge': l, 'einwohner': e}} for i, n, b, l, e, t in O],
         merkmale={'einwohner': {'name': 'Einwohner (gerundet)', 'einheit': 'Mio.'}})

# ---- Welche Dinge der Lern-App HumanMed zeigen kann (Kennungen sind dort dieselben)
# Quelle ist die Zuordnung aus dem Repository HumanMed, das dafür neben diesem Ordner liegen muss.
nur = {}
for k in sorted(json.load(open(H))): nur.setdefault(k.split('/')[0], []).append(k.split('/')[1])
schreibe('humanmed.json', nur=nur)

# ---- Was der Fernseher zeigen kann: alles in seinem Programm (aus dem Repository fernseher daneben)
sendungen = {}
for s in json.load(open(nachbar('fernseher', 'programm.json')))['sendungen']:
    sendungen.setdefault(s['id'].split('/')[0], []).append(s['id'].split('/', 1)[1])
schreibe('fernseher.json', nur={p: sorted(k) for p, k in sorted(sendungen.items())})
# Ereignisse aus ChronoGlobe außerhalb der Lernpakete: nur Kennung, Name und Jahr, damit die Apps einander folgen können
programm = json.load(open(nachbar('fernseher', 'programm.json')))
themen = {g['id']: g['name'] for g in programm['gruppen']}
eigene = [s for s in programm['sendungen'] if s['id'].startswith('chronoglobe/')]
O = 'chronoglobe/weitere'
schreibe('ereignisse.json', name='Weitere Ereignisse', quelle='Aus ChronoGlobe und Wikidata, nicht geprüft', merkmale={'jahr': {'name': 'Jahr'}},
    pakete=[{'id': 'chronoglobe', 'name': 'Weitere Ereignisse', 'wurzel': O}],
    dinge=[{'id': O, 'name': 'Weitere Ereignisse'}] + [{'id': f'{O}-{g}', 'name': themen[g], 'teilVon': O} for g in dict.fromkeys(s['gruppe'] for s in eigene)]
        + [{'id': s['id'], 'name': s['name'], 'teilVon': f"{O}-{s['gruppe']}", **({'auch': [s['en']]} if s['en'] and s['en'] != s['name'] else {}),
            'eigenschaften': {'jahr': str(s['jahr']) if s['jahr'] > 0 else f"{-s['jahr']} v. Chr.", 'globus': s['id'].split('/')[1]}} for s in eigene])

# ---- Was Cube Swap puzzeln kann (aus dem Repository cube-swap daneben)
puzzle = {}
for i in sorted(json.load(open(nachbar('cube-swap', 'baukasten.json')))):
    puzzle.setdefault(i.split('/')[0], []).append(i.split('/', 1)[1])
schreibe('cubeswap.json', nur=puzzle)

# ---- Namen der Körperteile, damit HumanMed auch ohne die Lern-App etwas zu sagen hat
# Dieselben Kennungen wie in den Inhalten der Lern-App, deshalb passt beides ohne Übersetzung zusammen.
dinge, pakete = [], []
for p, ks in nur.items():
    alle = {n['id']: n for n in json.load(open(f'{L}de/{p}.json'))['nodes']}
    wurzel, will = BUECHER[p].get('root', p.replace('-', '_')), {}
    for k in [wurzel] + ks:
        while k in alle and k not in will: will[k] = 1; k = alle[k].get('parent')
    pakete.append({'id': p, 'name': BUECHER[p]['de']['label'], 'wurzel': f'{p}/{wurzel}'})
    for k, n in alle.items():
        if k in will: dinge.append({'id': f'{p}/{k}', 'name': n['name'], **({'teilVon': f"{p}/{n['parent']}"} if n.get('parent') in will else {}), 'auch': [x for x in dict.fromkeys([n.get('en'), *(n.get('synonyms') or [])]) if x and x != n['name']], 'eigenschaften': {}})
# Lateinische Namen aus dem 3D-Modell, zum Wiederfinden eigener Einträge. Ein Teil im Modell ist nicht immer genau das Ding (Lider → Wimpern),
# deshalb gilt sein Name nur, wenn auch der englische derselbe ist.
glatt = lambda s: re.sub(r'\W+', ' ', re.sub(r'\([^)]*\)', ' ', s).lower()).removesuffix(' muscle').strip()
teilnamen, mehr = json.load(open(H.replace('verweise', 'namen'))), {}
bekannt = {d['id']: [d['name'], *d['auch']] for d in dinge}
for i, (_, lagen, *_rest) in json.load(open(H)).items():
    paare = {(t[0], t[1]) for lage, ns in lagen.items() for t in (teilnamen[lage][n] for n in ns) if t[1]}
    neu = sorted({la for en, la in paare if i in bekannt and glatt(en) in map(glatt, bekannt[i]) and glatt(la) not in map(glatt, bekannt[i])})
    if neu: mehr[i] = neu
open('koerper-namen.json', 'w').write(json.dumps(mehr, ensure_ascii=False, separators=(',', ':')))
schreibe('koerper.json', name='Namen der Körperteile', pakete=pakete, dinge=dinge)

# ---- Welche Bücher ein Inhalt bringt, folgt aus seinen Einstellungen (fach, nur, ohne): Ein neues Buch im Regal steht so von selbst im Katalog
katalog = json.load(open('../katalog.json'))
for k in katalog:
    if k['adresse'] != 'quellen/lernapp.html': continue
    e = k['einstellungen']
    k['pakete'] = sorted(p for p, d in BUECHER.items() if d['subject'] == e.get('fach', d['subject']) and p in e.get('nur', [p]) and p not in e.get('ohne', []))
open('../katalog.json', 'w').write(json.dumps(katalog, ensure_ascii=False, indent=1) + '\n')
