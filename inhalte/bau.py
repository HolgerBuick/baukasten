"""Erzeugt die Listen, die die Konsole von den anderen Projekten braucht. python3 inhalte/bau.py
HumanMed, Chemie und das gemeinsame Regal (colab-knowledge-graph, buecher/) müssen auf neuestem Stand neben diesem Projekt liegen, sonst bricht es ab.
Ob danach alles zusammenpasst, sagt python3 tests/bezuege.py."""
import json, os, re, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def nachbar(projekt, pfad):   # still überspringen hieße: Die Listen veralten, und keiner merkt es
    if os.path.exists(f'../../{projekt}/{pfad}'): return f'../../{projekt}/{pfad}'
    sys.exit(f'Es fehlt ../{projekt}/{pfad}. Bitte HolgerBuick/{projekt} neben diesen Ordner holen.')
H = nachbar('humanmed', 'modelle/verweise.json')
L = nachbar('colab-knowledge-graph', 'buecher/')
BUECHER = {d['file'][:-5]: d for d in json.load(open(L + 'index.json'))['datasets']}
def schreibe(datei, **d): json.dump(d, open(datei, 'w'), ensure_ascii=False, separators=(',', ':'))

# ---- Moleküle: aus dem Modul Chemie (Kennungen sind dort dieselben). Nur Namen, damit die Apps einander folgen können; Form und Erklärung hat die App.
C = json.load(open(nachbar('chemie', 'daten/molekuele.json')))
dinge = [{'id': 'molekuele/alle', 'name': 'Moleküle'}]
for m in C['verbindungen']:
    i = m['id']
    dinge.append({'id': 'molekuele/' + i, 'name': m['name'], 'auch': [*m['auch'], m['formel']], 'teilVon': 'molekuele/alle', 'eigenschaften': {'formel': m['formel']}})
    dinge += [{'id': f'molekuele/{i}.{n}', 'name': C['elemente'][a[0]]['name'] + 'atom', 'teilVon': 'molekuele/' + i} for n, a in enumerate(m['atome'])]
schreibe('molekuele.json', name='Moleküle', pakete=[{'id': 'molekuele', 'name': 'Moleküle', 'wurzel': 'molekuele/alle'}], dinge=dinge, merkmale={'formel': {'name': 'Formel'}})
# Was Chemie 3D zeigen kann: jede Verbindung und jedes ihrer Atome
schreibe('chemie.json', nur={'molekuele': [d['id'].split('/', 1)[1] for d in dinge[1:]]})

# ---- Was Pathways zeigen kann: jede Kennung aus seinen Schaubildern (Stationen, Wege, Bereiche). Namen und Texte kommen aus dem Regal.
nur = {}
for s in json.load(open(nachbar('pathways', 'daten/schaubilder.json')))['bilder']:
    ebenen = s.get('ebenen', [])   # eine Karte (das Gehirn) hat ihre Wege in Ebenen, jede Ebene eines Botenstoffs dazu dessen Kennung
    wege = [*s.get('wege', []), *(w for e in ebenen for w in e['wege'])]
    for i in [*s['ding'], *(x for k in s['knoten'] for x in [k['ding'], *k.get('auch', [])]), *(x['ding'] for x in [*wege, *s.get('bereiche', [])] if x.get('ding')), *(e['stoff'] for e in ebenen if e.get('stoff'))]:
        nur.setdefault(i.split('/')[0], set()).add(i.split('/', 1)[1])
schreibe('pathways.json', nur={p: sorted(k) for p, k in sorted(nur.items())})

# ---- Himmelskörper, Landeplätze und Flüge: aus dem Modul Sternwarte (Kennungen sind dort dieselben). Nur Namen, Erklärungen stehen im Astronomiebuch des Regals.
S = json.load(open(nachbar('sternwarte', 'daten/himmel.json')))['dinge']
def teil_von(d):
    # Sonnensystem und Sternenhimmel stehen für sich; was man am Himmel sieht, gehört zum Sternenhimmel
    if d['id'] in ('sonnensystem', 'sternbild'): return {}
    if d['art'] in ('sternbild', 'fixstern', 'nebel', 'ereignis'): return {'teilVon': 'himmel/sternbild'}
    if d.get('zeigt'): return {'teilVon': 'himmel/' + (d['zeigt'] if any(x['id'] == d['zeigt'] for x in S) else 'sternbild')}
    if d.get('bei'): return {'teilVon': 'himmel/' + d['bei']}
    if d['art'] == 'mission': return {'teilVon': 'himmel/' + d.get('ziel', 'sonnensystem')}
    return {'teilVon': 'himmel/' + (d.get('auf', 'mond') if d['art'] in ('landung', 'krater', 'flug', 'gegend') else 'erde' if d['id'] == 'mond' else 'sonnensystem')}
schreibe('himmel.json', name='Himmel', pakete=[{'id': 'himmel', 'name': 'Himmel', 'wurzel': 'himmel/sonnensystem'}],
    dinge=[{'id': 'himmel/' + d['id'], 'name': d['name'], **({'auch': d['auch']} if d.get('auch') else {}), **teil_von(d)} for d in S])
schreibe('sternwarte.json', nur={'himmel': [d['id'] for d in S]})

# ---- Quran: alle Suren, dazu die Verse, auf die ein Querverweis zeigt (Kennungen `quran/<Sure>[-<Vers>]`, Namen aus der Koran-App daneben)
suren = json.load(open(nachbar('koran-app', 'data/meta.json')))['s']
verse = {}
for x in json.load(open('querverweise.json')):
    for i in (x['von'], x['nach']):
        m = re.fullmatch(r'quran/(\d+)-(\d+)', i)
        if m: verse.setdefault(int(m[1]), set()).add(int(m[2]))
dinge = [{'id': 'quran/alle', 'name': 'Quran', 'auch': ['Koran']}]
for n, ar, name, deutsch, zahl, *_ in suren:
    dinge.append({'id': f'quran/{n}', 'name': name, 'auch': [deutsch, f'Sure {n}', ar], 'teilVon': 'quran/alle'})
    dinge += [{'id': f'quran/{n}-{a}', 'name': f'{name} {n}:{a}', 'teilVon': f'quran/{n}'} for a in sorted(verse.get(n, ()))]
schreibe('koran.json', name='Quran', pakete=[{'id': 'quran', 'name': 'Quran', 'wurzel': 'quran/alle'}], dinge=dinge)
schreibe('koran-nur.json', nur={'quran': [d['id'].split('/')[1] for d in dinge[1:]]})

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

# ---- Namen der Körperteile, damit HumanMed auch ohne die Bücher Namen hat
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
