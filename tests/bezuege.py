"""Passen die Projekte noch zusammen? Prüft jede Kennung, mit der eines auf ein anderes zeigt.

python3 tests/bezuege.py          Stand auf GitHub (main) der Nachbarn, dieser Ordner wie er ist
python3 tests/bezuege.py --hier   Ordner neben diesem, um eine Änderung dort vor dem Hochladen zu prüfen
Nach jedem Umbenennen, Löschen oder neuen Zuordnen von Kennungen in einem der Projekte laufen lassen."""
import gzip, hashlib, json, os, re, struct, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
HIER, WURZEL = '--hier' in sys.argv, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def eigen(p): return open(os.path.join(WURZEL, p), encoding='utf-8').read()
def lies(projekt, p): return roh(projekt, p).decode()
def roh(projekt, p):
    if HIER: return open(os.path.join(WURZEL, '..', projekt, p), 'rb').read()
    adresse = f'https://raw.githubusercontent.com/HolgerBuick/{projekt}/main/{p}'
    for warte in (5, 20, 60, None):   # GitHub ist manchmal kurz nicht erreichbar (503), das ist kein Fund
        try: return urllib.request.urlopen(adresse, timeout=60).read()
        except OSError as e:
            if warte is None or getattr(e, 'code', 503) not in (429, 500, 502, 503, 504): raise
            time.sleep(warte)
hol = lambda projekt, p: json.loads(lies(projekt, p))
fehler = []
def pruefe(was, soll, da, tun):
    soll = set(soll); weg = sorted(soll - da)
    print(f"{'FEHLT' if weg else 'gut  '} {was}{f' ({len(soll)})' if soll else ''}")
    if weg: fehler.append(was); print(f"      {len(weg)}: {', '.join(weg[:10])}\n      → {tun}")

REGAL = 'colab-knowledge-graph', 'buecher/'
buecher = {d['file'][:-5]: d for d in hol(REGAL[0], REGAL[1] + 'index.json')['datasets']}
aufgaben = [(p, REGAL, d['de']['file']) for p, d in buecher.items()]
with ThreadPoolExecutor(8) as pool:
    knoten = dict(zip([a[0] for a in aufgaben], pool.map(lambda a: hol(a[1][0], a[1][1] + a[2])['nodes'], aufgaben)))
namen = {f"{p}/{n['id']}": n['name'] for p, ns in knoten.items() for n in ns}
da = set(namen)
for f in ('molekuele', 'himmel', 'ereignisse', 'koran'): da |= {d['id'] for d in json.loads(eigen(f'inhalte/{f}.json'))['dinge']}

BAU = 'in der Konsole: python3 inhalte/bau.py'
quer = json.loads(eigen('inhalte/querverweise.json'))
pruefe('inhalte/querverweise.json', [x[e] for x in quer for e in ('von', 'nach')], da, 'Kennung dort anpassen')
pruefe('Querverweise ohne Erklärtexte: Wissen steht in den Bibliotheken', [f"{x['von']} → {x['nach']}" for x in quer if 'text' in x], set(), 'Satz in die Bibliothek verschieben, VERTRAG.md „Querverweise“')
katalog = {k['id']: k for k in json.loads(eigen('katalog.json'))}
im_katalog = [p for k in katalog.values() if k['adresse'] == 'quellen/lernapp.html' for p in k['pakete']]
pruefe('katalog.json: Jedes Buch des Regals gehört zu genau einem Inhalt', set(im_katalog) ^ set(buecher) | {p for p in im_katalog if im_katalog.count(p) > 1}, set(), BAU + '; neues Fach: dafür einen Inhalt im Katalog anlegen (einstellungen: fach)')
# Der Start (VERTRAG.md): jede App hat ihr Startbild unter demselben Namen wie im Katalog und ein Kapitel in der Anleitung; nichts ist vorausgewählt
als = {'lernen': 'lernapp'}
start = dict(re.findall(r"^    (\w+): \['([^']+)'", eigen('menue.js'), re.M))
soll = {als.get(i, i): k['name'] for i, k in katalog.items() if k.get('app')}
pruefe('Startbild: jede App hat eins, mit ihrem Namen', {f'{i}: {n}' for i, n in soll.items() if start.get(i) != n}, set(), 'START in menue.js anpassen')
pruefe('Anleitung: jede App hat ihr Kapitel', set(soll) - {i.split('/')[1] for i in da if i.startswith('console-guide/')}, set(), 'colab-knowledge-graph/buecher/quellen/console-guide ergänzen, dann bauen.py')
pruefe('katalog.json: Kein Inhalt bringt eine Vorauswahl mit', [i for i, k in katalog.items() if 'anfang' in k], set(), 'anfang streichen, VERTRAG.md „Der Start“')
pruefe('katalog.json: Was eine App voraussetzt, ist auch eine App', [v for k in katalog.values() for v in k.get('voraus', [])], {i for i, k in katalog.items() if k.get('app')}, 'voraus in katalog.json anpassen')
pruefe('Lernen: Die Lern-App ruft die Bibliothek, statt selbst Bücher zu zeigen', {'voraus'}, {'voraus'} if "hostSay('voraus'" in lies('colab-knowledge-graph', 'learning-app/index.html') else set(), 'Nachricht voraus fehlt in learning-app/index.html (VERTRAG.md)')
apps, gruppen = {i for i, k in katalog.items() if k.get('app')}, json.loads(eigen('gruppen.json'))
verlangt = lambda text: [a for l in re.findall(r'\?apps=([\w,]+)', text) for a in l.split(',')]
pruefe('gruppen.json: Jede App gibt es', [a for g in gruppen['vorgegeben'] for a in g['apps']] + verlangt(' '.join(gruppen['frueher'].values())), apps, 'gruppen.json anpassen')
pruefe('Links in die Konsole nennen Apps, die es gibt', verlangt(lies('cube-swap', 'js/baukasten.js') + lies('colab-knowledge-graph', 'learning-app/index.html') + lies('colab-knowledge-graph', 'learning-app/de.html')), apps, 'Link in der App anpassen (?apps=…)')
haelften = [re.search(r'\?part=(\w+)', k['einstellungen']['muster']) for k in katalog.values() if 'learning-app' in k.get('einstellungen', {}).get('muster', '')]
pruefe('Bibliothek und Lernen: Die Lern-App kennt ihre beiden Hälften', {m[1] if m else 'ohne part' for m in haelften} | {'read', 'learn'}, {t for t in ('read', 'learn') if f"part==='{t}'" in lies('colab-knowledge-graph', 'learning-app/index.html') and f'.part-{t}' in lies('colab-knowledge-graph', 'learning-app/index.html')} & {m[1] for m in haelften if m}, 'learning-app/index.html, `part`, oder katalog.json anpassen')

# Jeder Eintrag des Chemie-Buchs hat ein Molekül oder steht mit Absicht in ohne-molekuel.json: So fällt Neues auf
ohne = json.loads(eigen('tests/ohne-molekuel.json'))
ohne = {i for k, l in ohne.items() if k != 'hinweis' for i in l}
gleich = {frozenset((x['von'], x['nach'])) for x in quer if x.get('art') == 'gleich'}
mit = {i for p in gleich if any(j.startswith('molekuele/') for j in p) for i in p if not i.startswith('molekuele/')}
buch = {i for i in namen if i.startswith('biochemistry/')}
pruefe('Chemie-Buch: jeder Eintrag hat ein Molekül oder steht in tests/ohne-molekuel.json', buch, mit | ohne, 'Molekül in chemie/build/molekuele.py ergänzen und in querverweise.json verknüpfen, sonst in tests/ohne-molekuel.json eintragen')
pruefe('tests/ohne-molekuel.json: nichts Veraltetes', (ohne - buch) | (ohne & mit), set(), 'Zeile in tests/ohne-molekuel.json streichen')
# Heißt ein Eintrag der Lern-App wie ein Molekül, müssen beide verbunden sein
ruf = {}
for d in json.loads(eigen('inhalte/molekuele.json'))['dinge']:
    if d['id'].count('.') == 0 and d['id'] != 'molekuele/alle':
        for n in [d['name'], *d.get('auch', [])[:-1]]: ruf[n.lower()] = d['id']
de = {}
for p, d in buecher.items():
    de.update({f"{p}/{n['id']}": n['name'] for n in hol(REGAL[0], REGAL[1] + d['de']['file'])['nodes']})
pruefe('Gleiche Namen in Lern-App und Chemie sind verbunden', {f'{i} = {ruf[n.lower()]}' for i, n in de.items() if n.lower() in ruf and frozenset((i, ruf[n.lower()])) not in gleich}, set(), 'Zeile „gleich“ in inhalte/querverweise.json ergänzen')

modell = set(hol('humanmed', 'modelle/verweise.json'))
pruefe('HumanMed → Lern-App', modell, da, 'in humanmed: npm run verweise, danach ' + BAU)
liste = {f'{p}/{k}' for p, ks in json.loads(eigen('inhalte/humanmed.json'))['nur'].items() for k in ks}
pruefe('inhalte/humanmed.json auf dem Stand von HumanMed', modell ^ liste, set(), BAU)
koerper = {d['id']: d['name'] for d in json.loads(eigen('inhalte/koerper.json'))['dinge']}
pruefe('inhalte/koerper.json auf dem Stand der Lern-App', {i for i, n in koerper.items() if namen.get(i) != n} | (modell - set(koerper)), set(), BAU)

verb = hol('chemie', 'daten/molekuele.json')['verbindungen']
chemie = {f"molekuele/{m['id']}" for m in verb} | {f"molekuele/{m['id']}.{n}" for m in verb for n in range(len(m['atome']))}
liste = {f'{p}/{k}' for p, ks in json.loads(eigen('inhalte/chemie.json'))['nur'].items() for k in ks}
pruefe('inhalte/chemie.json und molekuele.json auf dem Stand von Chemie', (chemie ^ liste) | (chemie - da), set(), BAU)

himmel = {f"himmel/{d['id']}": d for d in hol('sternwarte', 'daten/himmel.json')['dinge']}
hier = {d['id']: d for d in json.loads(eigen('inhalte/himmel.json'))['dinge']}
liste = {f'{p}/{k}' for p, ks in json.loads(eigen('inhalte/sternwarte.json'))['nur'].items() for k in ks}
pruefe('inhalte/himmel.json und sternwarte.json auf dem Stand der Sternwarte', (set(himmel) ^ set(hier)) | (set(himmel) ^ liste) | {i for i, d in himmel.items() if i in hier and (hier[i]['name'], hier[i].get('auch', [])) != (d['name'], d.get('auch', []))}, set(), BAU)

schau = hol('pathways', 'daten/schaubilder.json')
zeigbar = {i for b in schau['bilder'] for i in [*b['ding'], *(x for k in b['knoten'] for x in [k['ding'], *k.get('auch', [])]),
           *(x['ding'] for x in [*b.get('wege', []), *(w for e in b.get('ebenen', []) for w in e['wege']), *b.get('bereiche', [])] if x.get('ding')), *(e['stoff'] for e in b.get('ebenen', []) if e.get('stoff'))]}
pruefe('Pathways → Inhalte', zeigbar, da, 'Kennung in pathways/daten/quellen anpassen, python3 build/bauen.py')
liste = {f'{p}/{k}' for p, ks in json.loads(eigen('inhalte/pathways.json'))['nur'].items() for k in ks}
pruefe('inhalte/pathways.json auf dem Stand von Pathways', zeigbar ^ liste, set(), BAU)

suren = json.loads(eigen('inhalte/koran.json'))['dinge']
pruefe('Quran: Jeder Vers, auf den ein Querverweis zeigt, steht in inhalte/koran.json', {x[e] for x in quer for e in ('von', 'nach') if x[e].startswith('quran/')}, {d['id'] for d in suren}, BAU)
momente = set(hol('radiotimemachine', 'specials.json')) | {m['id'] for m in hol('radiotimemachine', 'moments.json')['moments']}
pruefe('Radio-Momente in den Büchern', [n['radio'] for ns in knoten.values() for n in ns if n.get('radio') and not re.fullmatch(r'\d{4}', n['radio'])], momente, 'in colab-knowledge-graph, buecher/quellen/<buch>/zeit_ort.txt radio=… anpassen, dann buecher/bauen.py')

programm = hol('fernseher', 'programm.json')['sendungen']
pruefe('Fernseher → Inhalte', [s['id'] for s in programm], da, 'in fernseher: python3 tools/baue_programm.py')
liste = {f'{p}/{k}' for p, ks in json.loads(eigen('inhalte/fernseher.json'))['nur'].items() for k in ks}
pruefe('inhalte/fernseher.json auf dem Stand des Fernsehers', {s['id'] for s in programm} ^ liste, set(), BAU)
globus = lies('chronoglobe', 'index.html')
fest = json.JSONDecoder().raw_decode(globus[globus.index('const DATEN=') + 12:])[0]
andere = {f"{p}/{n['id']}": n.get('synonyms') for p, ns in knoten.items() for n in ns}
pruefe('ChronoGlobe: Die anderen Namen („Mauerfall“) sind auf dem Stand der Bücher', {f"{d['lp']}/{d['id']}" for d in fest if d.get('lp') and (d.get('auch') or None) != (andere.get(f"{d['lp']}/{d['id']}") or None)}, set(), 'in chronoglobe: python3 build.py')
punkte = {'chronoglobe/' + z[0].lower() for k in re.findall(r"(\w+):\['", re.search(r'const KATS=\{.*?\};', globus)[0]) for z in hol('chronoglobe', f'punkte/{k}.json')}
pruefe('Weitere Ereignisse → ChronoGlobe', [s['id'] for s in programm if s['id'].startswith('chronoglobe/')], punkte | {'chronoglobe/' + d['id'] for d in fest if not d.get('lp')}, 'in fernseher: Kennung in videos.json anpassen, python3 tools/baue_programm.py')
pruefe('ChronoGlobe ohne eigene Videos: Die gehören dem Fernseher', re.findall(r'youtube[\w.-]*|ytimg', lies('chronoglobe', 'src/app.html'), re.I), set(), 'Video in fernseher/videos.json eintragen, in ChronoGlobe entfernen')

bilder = hol('cube-swap', 'baukasten.json'); puzzle = set(bilder)      # je Kennung eine Liste „motiv“ oder „motiv:teil“, das beste Bild zuerst
pruefe('Cube Swap → Inhalte', puzzle, da, 'Kennung in cube-swap/baukasten.json anpassen')
liste = {f'{p}/{k}' for p, ks in json.loads(eigen('inhalte/cubeswap.json'))['nur'].items() for k in ks}
pruefe('inhalte/cubeswap.json auf dem Stand von Cube Swap', puzzle ^ liste, set(), BAU)
pruefe('Cube Swap lädt für „Für unterwegs laden“ alle Bilder', {w for w in ("has('mitnehmen')", "method:'offline'", "postMessage('scans'") if w not in lies('cube-swap', 'js/pwa.js')}, set(), '?mitnehmen in cube-swap/js/pwa.js, VERTRAG.md „Fremde Seiten“')
teile, motive = set(re.findall(r"'(\w+)'", lies('cube-swap', 'js/parts.js'))), set(re.findall(r"'(\w+)'", re.search(r'const MOTIFS = \[(.*?)\]', lies('cube-swap', 'index.html'))[1]))
neu = lies('cube-swap', 'js/bodies.js'); motive |= set(re.findall(r'^  (\w+):\{en:', neu, re.M)); teile |= set(re.findall(r'\["(\w+)","', neu))      # die Modelle aus tools/bodies.txt
alle = [b.split(':') for l in bilder.values() for b in l]
pruefe('Cube Swap: Puzzlebilder zu den Kennungen', [b[0] for b in alle], motive, 'in cube-swap: node tools/links.js')
pruefe('Cube Swap: antippbare Teile', [b[1] for b in alle if b[1:]], teile, 'in cube-swap: node tools/links.js')

# Jede eigene App hat denselben Knopf in die Konsole (VERTRAG.md, „Gemeinsame Bedienung“)
FORM = 'display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:44px;height:44px;padding:0;border-radius:50%;font-size:20px;line-height:1;text-decoration:none'
ohne_leer = lambda s: re.sub(r'\s', '', s)
SYMBOL = re.search(r'id="bausteine"[^>]*>(<svg.*?</svg>)', eigen('index.html'))[1]   # das Konsolen-Zeichen, überall dasselbe
schlecht = []
for app, projekt, seite, stil in [('humanmed', 'humanmed', 'src/seite.html', 'src/seite.html'), ('chemie', 'chemie', 'index.html', 'stil.css'),
        ('lernen', 'colab-knowledge-graph', 'learning-app/index.html', 'learning-app/index.html'), ('globus', 'chronoglobe', 'src/app.html', 'src/app.html'),
        ('radio', 'radiotimemachine', 'index.html', 'style.css'),
        ('fernseher', 'fernseher', 'index.html', 'style.css'),
        ('cubeswap', 'cube-swap', 'index.html', 'style.css'), ('sternwarte', 'sternwarte', 'index.html', 'stil.css'), ('pathways', 'pathways', 'index.html', 'stil.css'),
        ('koran', 'koran-app', 'index.html', 'css/app.css')]:
    knopf = re.search(r'<a class="bk-knopf"[^>]*>' + re.escape(SYMBOL) + '</a>', lies(projekt, seite))
    if not knopf or f'/baukasten/?apps={app}"' not in knopf[0]: schlecht.append(f'{projekt}: Knopf fehlt oder führt woandershin')
    if ohne_leer(FORM) not in ohne_leer(lies(projekt, stil)): schlecht.append(f'{projekt}: Knopf sieht anders aus')
pruefe('Jede App hat denselben Konsolen-Knopf', schlecht, set(), 'angleichen, VERTRAG.md „Gemeinsame Bedienung“')
ohne_menue = {p for p, seite in [('humanmed', 'src/seite.html'), ('chemie', 'index.html'), ('chronoglobe', 'src/app.html'), ('radiotimemachine', 'index.html'), ('fernseher', 'index.html'), ('colab-knowledge-graph', 'learning-app/index.html'), ('cube-swap', 'index.html'), ('sternwarte', 'index.html'), ('pathways', 'index.html'), ('koran-app', 'index.html')]
              if not re.search(r'>(<i aria-hidden="true">)?⋯<', lies(p, seite))}
pruefe('Jede App hat das Menü ⋯', ohne_menue, set(), 'angleichen, VERTRAG.md „Gemeinsame Bedienung“')
# Beim Antippen blitzt kein Rechteck auf: menue.js schaltet die Markierung von Android ab, keine App schaltet sie wieder ein
pruefe('Antippen ohne Rechteck', {'menue.js'}, {'menue.js'} if 'html{-webkit-tap-highlight-color:transparent}' in eigen('menue.js') else set(), 'Regel in menue.js wiederherstellen, VERTRAG.md „Gemeinsame Bedienung“')
# Installieren ist überall gleich: nur menue.js, keine App zeigt oder fängt etwas Eigenes
pruefe('Alle Apps installieren auf dieselbe Weise', {p for p, seite, code in [('humanmed', 'src/seite.html', 'src/app.js'), ('chemie', 'index.html', 'js/app.js'), ('chronoglobe', 'src/app.html', 'src/app.html'), ('radiotimemachine', 'index.html', 'ui.js'),
                                             ('fernseher', 'index.html', 'app.js'), ('colab-knowledge-graph', 'learning-app/index.html', 'learning-app/index.html'), ('cube-swap', 'index.html', 'js/baukasten.js'), ('sternwarte', 'index.html', 'js/app.js'), ('pathways', 'index.html', 'js/app.js'), ('koran-app', 'index.html', 'js/app.js')]
                                             if re.search(r'hb-installieren|beforeinstallprompt', (lies(p, seite) + lies(p, code)).replace(eigen('menue.js').strip(), ''))},
       set(), 'Eigenes entfernen, das macht menue.js, VERTRAG.md „Gemeinsame Bedienung“')
ohne_leiste = {p for p, seite in [('humanmed', 'src/seite.html'), ('chemie', 'index.html'), ('chronoglobe', 'src/app.html'), ('radiotimemachine', 'index.html'), ('fernseher', 'index.html'), ('colab-knowledge-graph', 'learning-app/index.html'), ('cube-swap', 'index.html'), ('sternwarte', 'index.html'), ('pathways', 'index.html'), ('koran-app', 'index.html')]
               if not all(re.search(r'class="[^"]*\b' + k + r'\b', lies(p, seite)) for k in ('hb-name', 'hb-mehr', 'hb-rund'))}
pruefe('Jede App hat dieselbe Leiste oben: Name, Konsole, ⋯', ohne_leiste, set(), 'angleichen, VERTRAG.md „Gemeinsame Bedienung“')
def versteckt_menue(p, stil, code):
    """Blendet eine eingebettete App ihr ⋯ aus? Entweder direkt, oder mit der ganzen Leiste, ohne den Knopf vorher umzuhängen."""
    for wahl, regel in re.findall(r'([^{}]*\.drin[^{}]*)\{([^{}]*)\}', lies(p, stil)):
        wahl = re.sub(r':not\([^()]*\)', '', wahl)
        if not re.search(r'display:\s*none', regel):
            continue
        if re.search(r'#(menuAuf|appAuf|menue)\b|\.hb-mehr', wahl):
            return True
        if re.search(r'\.drin header\s*(,|$)', wahl) and "append($('menuAuf'))" not in lies(p, code):
            return True
    return False
pruefe('Das Menü ⋯ bleibt in der Konsole', {p for p, stil, code in [('humanmed', 'src/seite.html', 'src/app.js'), ('chemie', 'stil.css', 'js/app.js'), ('chronoglobe', 'src/app.html', 'src/app.html'), ('radiotimemachine', 'style.css', 'ui.js'),
                                             ('fernseher', 'style.css', 'app.js'), ('colab-knowledge-graph', 'learning-app/index.html', 'learning-app/index.html'), ('cube-swap', 'style.css', 'js/baukasten.js'), ('sternwarte', 'stil.css', 'js/app.js'), ('pathways', 'stil.css', 'js/app.js'), ('koran-app', 'css/app.css', 'js/app.js')] if versteckt_menue(p, stil, code)},
       set(), 'sichtbar lassen oder umhängen, VERTRAG.md „Gemeinsame Bedienung“')
zweite = []   # Suchfelder, die ohne ein geöffnetes Fenster zu sehen sind, sind in der Konsole weg, und dessen Suche fragt die App
for p, seite, code in [('humanmed', 'src/seite.html', 'src/app.js'), ('chronoglobe', 'src/app.html', 'src/app.html'), ('fernseher', 'index.html', 'app.js'), ('colab-knowledge-graph', 'learning-app/index.html', 'learning-app/index.html'),
                       ('chemie', 'index.html', 'js/app.js'), ('radiotimemachine', 'index.html', 'ui.js'), ('cube-swap', 'index.html', 'js/baukasten.js'),
                       ('sternwarte', 'index.html', 'js/app.js'), ('pathways', 'index.html', 'js/app.js'), ('koran-app', 'index.html', 'js/konsole.js')]:
    if not re.search(r'<hb-suche[ >]', lies(p, seite)): zweite.append(f'{p}: zweites Suchfeld in der Konsole')
    if not re.search(r'window\.hbSuche ?=(?!=)', re.sub(r'//.*', '', lies(p, code))): zweite.append(f'{p}: antwortet der Suche der Konsole nicht')
voll = {k['id'] for k in katalog.values() if k.get('einstellungen', {}).get('sucht')}
SUCHT = {'globus': ('chronoglobe', 'src/app.html'), 'bibliothek': ('colab-knowledge-graph', 'learning-app/index.html'), 'fernseher': ('fernseher', 'app.js'), 'humanmed': ('humanmed', 'src/app.js'),
         'chemie': ('chemie', 'js/app.js'), 'radio': ('radiotimemachine', 'ui.js'), 'cubeswap': ('cube-swap', 'js/baukasten.js'), 'sternwarte': ('sternwarte', 'js/app.js'), 'pathways': ('pathways', 'js/app.js'), 'koran': ('koran-app', 'js/konsole.js')}
stumm = {i for i, (p, code) in SUCHT.items() if i in voll and not re.search(r'hbSuche\.alles ?= ?true', lies(p, code))}
pruefe('katalog.json: Wer `sucht: true` hat, bringt eine vollständige Suche mit', voll, set(SUCHT) - stumm, 'hbSuche.alles in der App setzen und die App hier in der Prüfung nennen')
seite = lambda k: re.split(r'[?#]', k.get('einstellungen', {}).get('muster', k['id']))[0]
geladen = {seite(k) for k in katalog.values() if k.get('offline') or k.get('netz') is True}
pruefe('katalog.json: Jede App gehört zu „Für unterwegs laden“ (`offline`) oder braucht immer Internet (`netz`)', {i for i, k in katalog.items() if k.get('app') and seite(k) not in geladen}, set(), '`offline` (MB) im Katalog, VERTRAG.md `mitnehmen`')
pruefe('katalog.json: Jede App sucht selbst (`sucht`: true, oder false ohne eigene Funde)', {i for i, k in katalog.items() if k.get('app') and 'sucht' not in k.get('einstellungen', {})}, set(), 'hbSuche in der App und `sucht` im Katalog, VERTRAG.md „Ein Suchfeld für alles“')
# Unter allen Namen aus den Büchern ist in jeder App dasselbe zu finden: Die Abschriften in den Apps müssen auf dem Stand der Bücher sein
deutsch = {f"{p}/{n['id']}": n for p, ns in knoten.items() for n in ns}
with ThreadPoolExecutor(8) as pool:
    englisch = {f"{p}/{n['id']}": n for p, b in zip(buecher, pool.map(lambda d: hol(REGAL[0], REGAL[1] + d['file']), buecher.values())) for n in b['nodes']}
def buchnamen(i): return {x for x in (deutsch[i]['name'], englisch[i]['name'], *deutsch[i].get('synonyms', []), *englisch[i].get('synonyms', [])) if x}
def vergleiche(was, hat, abhilfe, mehr=False):
    """hat: Kennung → Namen in der App; mehr: Die App darf weitere eigene Namen haben"""
    pruefe(f'{was}: Die Namen für die Suche sind auf dem Stand der Bücher', {i for i, l in hat.items() if i in deutsch and (buchnamen(i) - set(l) or not mehr and set(l) - buchnamen(i))}, set(), abhilfe)
vergleiche('Fernseher', {s['id']: [s['name'], s['en'], *s.get('auch', [])] for s in programm if s['en']}, 'in fernseher: python3 tools/baue_programm.py', mehr=True)
v, w = hol('humanmed', 'modelle/verweise.json'), hol('humanmed', 'modelle/suchworte.json')['worte']
pruefe('HumanMed: Jeder Eintrag hat Namen für die Suche', set(v) ^ set(w), set(), 'in humanmed: npm run verweise')
vergleiche('HumanMed', {i: [v[i][0], *w[i]] for i in v if i in w}, 'in humanmed: npm run verweise', mehr=True)
# Bewegungen: Was sie zeigen, steht im Regal (buecher/moves), wie sich der Körper bewegt, in HumanMed. Die Filme im Regal sind daraus gedreht.
moves, gaenge = hol(REGAL[0], REGAL[1] + 'moves/index.json'), hol('humanmed', 'modelle/gaenge.json')
soll = {i: {**m['de'], 'eintraege': m['eintraege']} for i, m in moves.items() if m['eintraege']}
pruefe('HumanMed: Name und Merkmale der Krankheits-Bewegungen sind auf dem Stand des Regals', {i for i in soll.keys() | gaenge.keys() if soll.get(i) != gaenge.get(i)}, set(), 'in humanmed: npm run verweise')
pruefe('HumanMed: Jeder Eintrag mit einer Bewegung im Regal zeigt sie auch in 3D', {f'{i}: {k}' for i, m in soll.items() for k in m['eintraege']}, {f'{l[3]}: {k}' for k, l in v.items() if len(l) > 3}, 'in humanmed: npm run verweise')
def bewegungen():
    """Prüfsumme je Bewegung, wie in humanmed/build/filme.mjs"""
    b = gzip.decompress(roh('humanmed', 'modelle/bewegungen.bin')); n = struct.unpack('<I', b[:4])[0]; o = 4 + n
    breit, zahl = len(hol('humanmed', 'modelle/gelenke.json')['eltern']) * 3 + 3, lambda x: str(int(x) if x == int(x) else x)
    for l in json.loads(b[4:4 + n])['liste']:
        ende = o + l['bilder'] * breit * 2; yield l['id'], hashlib.sha1(b[o:ende] + ','.join(map(zahl, l['blick'])).encode()).hexdigest()[:12]; o = ende
da, stand = dict(bewegungen()), hol(REGAL[0], REGAL[1] + 'moves/stand.json')
pruefe('Regal: Die Filme zeigen die Bewegungen von HumanMed, wie sie jetzt sind', {i for i in moves if stand.get(i) != da.get(i, '-')}, set(), 'in humanmed: npm run seite && node build/filme.mjs [Kennung], dann in colab-knowledge-graph: python3 buecher/bauen.py')
w = hol('cube-swap', 'names.json')
pruefe('Cube Swap: Jedes Ding hat Namen für die Suche', puzzle ^ set(w), set(), 'in cube-swap: node tools/links.js')
vergleiche('Cube Swap', w, 'in cube-swap: node tools/links.js')
w = hol('radiotimemachine', 'ereignisse.json')
pruefe('Radio: Alle Ereignisse mit `radio` in den Büchern sind zu finden', {f"{e['id']} {e['radio']}" for e in w} ^ {f"{i} {n['radio']}" for i, n in deutsch.items() if n.get('radio')}, set(), 'in radiotimemachine: python3 tools/build_ereignisse.py')
vergleiche('Radio', {e['id']: [e['name'], *e['auch']] for e in w}, 'in radiotimemachine: python3 tools/build_ereignisse.py')
w, soll = hol('chemie', 'daten/namen.json'), {}
for p in gleich:
    for m in p:
        if m.startswith('molekuele/'): soll.setdefault(m[10:], set()).update(*(buchnamen(i) for i in p if i in deutsch))
soll = {m: l for m, l in soll.items() if l}
pruefe('Chemie: Die Namen für die Suche sind auf dem Stand der Bücher', {m for m in soll.keys() | w.keys() if soll.get(m) != set(w.get(m, []))}, set(), 'in chemie: python3 build/namen.py')
vergleiche('Pathways', schau['dinge'], 'in pathways: python3 build/bauen.py')
pruefe('Ein Suchfeld für alles', zweite, set(), 'hb-suche und window.hbSuche, VERTRAG.md „Gemeinsame Bedienung“')
ohne_zu = {p for p, seite in [('humanmed', 'src/seite.html'), ('chemie', 'index.html'), ('chronoglobe', 'src/app.html'), ('radiotimemachine', 'index.html'), ('fernseher', 'index.html'), ('colab-knowledge-graph', 'learning-app/index.html'), ('cube-swap', 'index.html'), ('sternwarte', 'index.html'), ('pathways', 'index.html'), ('koran-app', 'index.html')]
           if not re.search(r'class="[^"]*\bhb-zu\b', lies(p, seite))}
stur = {f'{p}: {(re.search(r'id="([^"]+)"', t) or [0, t[:60]])[1]}' for p, seite in [('humanmed', 'src/seite.html'), ('chronoglobe', 'src/app.html'), ('radiotimemachine', 'index.html')]
        for t in re.findall(r'<(?:section|div|aside|form)\b[^>]*class="[^"]*\b(?:blatt|glas|infosheet|momentmenu)\b[^>]*>', lies(p, seite)) if re.search(r'\shidden\b', t) and not re.search(r'hb-blatt|data-hb-zurueck|id="treffer"', t)}   # #treffer geht mit seiner Suche zu
pruefe('Die Zurück-Taste schließt alles, was aufgeht', stur, set(), 'data-hb-zurueck setzen, VERTRAG.md „Gemeinsame Bedienung“')
pruefe('Jede App schließt ihre Fenster mit demselben ✕', ohne_zu, set(), 'angleichen, VERTRAG.md „Gemeinsame Bedienung“')
# Kein Wort „Schließen“ und kein selbst gebautes ✕: Jeder solche Knopf ist das gemeinsame (hb-zu). Ausgenommen: Vollbild beenden, Meldungszeilen und Suchfeld-Leeren
fremd_zu = {f'{p}: {t[:70]}' for p, dateien in [('humanmed', ['src/seite.html', 'src/app.js']), ('chemie', ['index.html']), ('chronoglobe', ['src/app.html']), ('radiotimemachine', ['index.html']),
                                              ('fernseher', ['index.html']), ('cube-swap', ['index.html', 'js/organ.js']), ('sternwarte', ['index.html']), ('pathways', ['index.html']), ('koran-app', ['index.html'])]
            for d in dateien for t in re.findall(r'<button\b[^>]*>\s*(?:✕|×|Schließen|Close)\s*</button>', lies(p, d)) if not re.search(r'\bhb-zu\b|id="vollbildZu"', t)}
pruefe('Kein Fenster hat einen eigenen Schließen-Knopf', fremd_zu, set(), 'class="hb-zu" mit ✕ oben rechts, VERTRAG.md „Gemeinsame Bedienung“')

# Menü, Farben und Abgleich liegen nur in der Konsole; die Apps laden sie von /baukasten/. Nur die Lern-App, die als eine
# Datei laufen muss, hat alle drei eingesetzt. Dazu helle Farben und der Block <hb-menue>.
SEITEN = [('humanmed', 'src/seite.html', 'src/seite.html'), ('chemie', 'index.html', 'stil.css'), ('chronoglobe', 'src/app.html', 'src/app.html'),
          ('radiotimemachine', 'index.html', 'style.css'), ('fernseher', 'index.html', 'style.css'), ('cube-swap', 'index.html', 'style.css'),
          ('sternwarte', 'index.html', 'stil.css'), ('pathways', 'index.html', 'stil.css'), ('koran-app', 'index.html', 'css/app.css'),
          ('colab-knowledge-graph', 'learning-app/index.html', 'learning-app/index.html')]
GEMEINSAM = ('aussehen.js', 'stand.js', 'menue.js')
def vorhanden(projekt, p):
    try: roh(projekt, p); return True
    except (FileNotFoundError, urllib.error.HTTPError): return False
anders = []
for p, seite, stil in SEITEN:
    text = lies(p, seite)
    if p == 'colab-knowledge-graph':
        anders += [f'{p}: {d} fehlt oder ist eine andere (python3 einsetzen.py)' for d in GEMEINSAM if eigen(d).strip() not in text]
        rest = text
        for d in GEMEINSAM: rest = rest.replace(eigen(d).strip(), '')
        if "hbStand.quelle('lernapp'" not in rest: anders.append(f'{p}: gleicht wieder selbst ab statt über stand.js')
    else:
        orte = [re.search(rf'<script src="/baukasten/{d}"( data-app="\w+")?></script>', text) for d in GEMEINSAM]
        anders += [f'{p}: lädt /baukasten/{d} nicht' for d, m in zip(GEMEINSAM, orte) if not m]
        if all(orte) and not orte[0].start() < orte[1].start() < orte[2].start(): anders.append(f'{p}: falsche Reihenfolge (aussehen, stand, menue)')
        anders += [f'{p}: eigene Kopie von {d}' for d in GEMEINSAM if vorhanden(p, d)]
        anders += [f'{p}: sw.js hält /baukasten/{d} nicht für ohne Netz bereit' for d in GEMEINSAM if f'/baukasten/{d}' not in lies(p, 'sw.js')]
    if 'html[data-theme=light]' not in lies(p, stil): anders.append(f'{p}: keine hellen Farben')
    if '<hb-menue' not in text: anders.append(f'{p}: kein gemeinsamer Menüblock')
pruefe('Alle Apps: dasselbe Menü, derselbe Abgleich, zusammen hell oder dunkel', anders, set(), 'aus /baukasten/ laden, VERTRAG.md „Gemeinsame Bedienung“')

# Drehen in 3D geht überall gleich: nur drehen.js, keine App dreht selbst
anders = []
for p, seite, _ in SEITEN:
    if p not in ('humanmed', 'chemie', 'sternwarte', 'chronoglobe', 'radiotimemachine', 'cube-swap'): continue
    text = lies(p, seite)
    wo = text.find('<script src="/baukasten/drehen.js"></script>')
    if wo < 0 or wo < text.find('/baukasten/menue.js'): anders.append(f'{p}: lädt /baukasten/drehen.js nicht nach menue.js')
    if vorhanden(p, 'drehen.js'): anders.append(f'{p}: eigene Kopie von drehen.js')
    if '/baukasten/drehen.js' not in lies(p, 'sw.js'): anders.append(f'{p}: sw.js hält /baukasten/drehen.js nicht für ohne Netz bereit')
pruefe('3D-Apps: ein Drehen', anders, set(), 'VERTRAG.md „Drehen in 3D“')

# Der Vertrag „Die Konsole und ihre Apps“: Jede App hat eine eigene Adresse (läuft allein), und jedes Projekt weiß davon
pruefe('Jede App läuft auch allein unter ihrer Adresse', {i for i, k in katalog.items() if k.get('app') and not re.match(r'https://holgerbuick\.github\.io/(?!baukasten/)', k.get('einstellungen', {}).get('muster', ''))}, set(), 'eigene Seite, VERTRAG.md „Die Konsole und ihre Apps“')
pruefe('Jedes Projekt kennt den Vertrag mit der Konsole', {p for p, *_ in SEITEN if '„Die Konsole und ihre Apps“' not in lies(p, 'CLAUDE.md')}, set(), 'Abschnitt „Gehört zur Konsole“ in CLAUDE.md ergänzen')

# Speichern und Abgleichen: Jeder Schlüssel einer App steht in stand.js im Verzeichnis (mitnehmen oder auf dem Gerät lassen)
verzeichnis = eigen('stand.js').split('const APPS = {')[1].split('\n  };')[0]
bekannt = set(re.findall(r"'([^'\n]+)'", verzeichnis))
def eingeordnet(k):
    if k in bekannt or any(b.endswith('*') and k.startswith(b[:-1]) for b in bekannt): return True
    return k.endswith((':', '-', '_')) and any(b.startswith(k) for b in bekannt)   # Anfang eines zusammengesetzten Namens
SPEICHERT = [(None, 'huelle.js start.js lager.js gruppen.js abgleich.js'),
    ('humanmed', 'src/app.js src/puzzle.js'), ('chemie', 'js/app.js js/netz.js'), ('chronoglobe', 'src/app.html'),
    ('radiotimemachine', 'app.js ui.js player.js globe.js dial.js'), ('fernseher', 'app.js speicher.js'), ('sternwarte', 'js/app.js'), ('pathways', 'js/app.js'),
    ('koran-app', 'js/store.js js/views-misc.js js/konsole.js js/app.js'),
    ('cube-swap', 'index.html js/i18n.js js/album.js js/sticks.js js/tour.js js/photo.js js/puzzle.js js/sound.js'),
    ('colab-knowledge-graph', 'learning-app/index.html')]
SCHLUESSEL = re.compile(r"""['"`]((?:hb:|baukasten:|humanmed-|cubeswap-|rtm-|fernseher:|chemie:|pathways:|koran-dl-|quran-app|wg_)[\w:.-]*)['"`]|localStorage\.(?:get|set)Item\(\s*['"]([^'"]+)['"]""")
ANDERES = {'rtm-nocors', 'rtm-audio', 'rtm-saved', 'cubeswap-resume'}   # nicht in localStorage (Zwischenspeicher, Sitzung) oder nur noch gelöscht
neu = []
for p, dateien in SPEICHERT:
    for d in dateien.split():
        text = eigen(d) if p is None else lies(p, d)
        neu += [f'{p or "baukasten"}/{d}: {k}' for k in {a or b for a, b in SCHLUESSEL.findall(text)} - ANDERES if not eingeordnet(k)]
pruefe('Speichern: Jeder Schlüssel ist eingeordnet (auf alle Geräte oder nur hier)', neu, set(), 'in stand.js ins Verzeichnis: mit oder geraet, VERTRAG.md „Speichern und Abgleichen“')
# Aufklapp-Listen (<select>) sehen überall gleich aus: nur menue.js sagt, wie
pruefe('Alle Apps: dieselbe Aufklapp-Liste', {p for p, seite, stil in SEITEN if re.search(r'::picker\(select\)|base-select', lies(p, stil).replace(eigen('menue.js').strip(), ''))}, set(), 'eigene Regeln für die Liste entfernen, sie stehen in menue.js, VERTRAG.md „Gemeinsame Bedienung“')
# Knopfreihen sind überall dieselbe Werkzeugleiste (VERTRAG.md, „Gemeinsame Bedienung“)
pruefe('Alle Apps: eine Werkzeugleiste', {p for p, seite in [('humanmed', 'src/seite.html'), ('chemie', 'index.html'), ('cube-swap', 'index.html'), ('fernseher', 'index.html'), ('sternwarte', 'index.html'), ('pathways', 'index.html'), ('koran-app', 'index.html')] if 'hb-werk' not in lies(p, seite)}, set(), 'Knopfreihen bekommen die Klasse hb-werk, VERTRAG.md „Gemeinsame Bedienung“')
# Körper in 3D verhalten sich gleich (VERTRAG.md, „Gemeinsame Bedienung“): dieselbe Markierfarbe
KOERPER = {'HumanMed': lies('humanmed', 'src/app.js') + lies('humanmed', 'src/marke.js'), 'Cube Swap': lies('cube-swap', 'index.html') + lies('cube-swap', 'js/baukasten.js') + lies('cube-swap', 'js/parts.js') + lies('cube-swap', 'js/volume.js') + lies('cube-swap', 'js/markcolour.js')}
anders = [f'{n}: {was}' for n, code in KOERPER.items() for was, soll in (('meldet sich nicht als Körper (koerper)', r'koerper ?: ?true'), ('andere Markierfarbe', r'(vec3|Vector3)\(0?\.1, ?0?\.85, ?1(\.0?)?\)')) if not re.search(soll, code)]
pruefe('HumanMed und Cube Swap: gleiche Markierfarbe', anders, set(), 'in der App nachziehen, VERTRAG.md „Gemeinsame Bedienung“')

# Ein Design (VERTRAG.md): keine Emojis in der Oberfläche, keine Pillen. Nachgebaute Geräte (Radio, Fernseher) behalten ihre Formen.
EMOJI = re.compile('[\U0001F000-\U0001FAFF\u2300-\u2317\u2319-\u23FF\u25B6\u25C0\u2600-\u2712\u2714\u2716\u2718-\u27BF\u2B00-\u2BFF]')
PILLE = re.compile(r'border-radius:\s*[^;}"]*(?<![\d.])(1[6-9]|[2-9]\d|\d{3,})px')
OBERFLAECHE = [(None, 'index.html huelle.js start.js lager.js wahl.js suche.js ansicht.js kern.js menue.js stand.js ansichten/fremd.html stil.css huelle.css'),
    ('humanmed', 'src/seite.html src/app.js src/deutsch.js src/orte.js'), ('chemie', 'index.html stil.css js/app.js'), ('chronoglobe', 'src/app.html'),
    ('radiotimemachine', 'index.html app.js ui.js dial.js player.js globe.js style.css'), ('fernseher', 'index.html app.js speicher.js style.css'),
    ('colab-knowledge-graph', 'learning-app/index.html'), ('cube-swap', 'index.html style.css js/app.js js/baukasten.js js/album.js js/albumui.js js/tour.js js/i18n.js js/bodies.js'),
    ('sternwarte', 'index.html stil.css js/app.js js/szene.js'), ('pathways', 'index.html stil.css js/app.js js/zeichnen.js'),
    ('koran-app', 'index.html css/app.css js/app.js js/konsole.js js/util.js js/views-core.js js/views-learn.js js/views-misc.js')]
GERAETE = {('radiotimemachine', 'style.css'), ('fernseher', 'style.css')}
def oberflaeche(auftrag):
    p, datei = auftrag
    try: text = eigen(datei) if p is None else lies(p, datei)
    except (FileNotFoundError, urllib.error.HTTPError): return []
    text = re.sub(r'/\*.*?\*/|(?<=\s)//[^\n]*', lambda m: '\n' * m[0].count('\n'), text, flags=re.S)
    regeln = [(EMOJI, 'Emoji')] + ([] if (p, datei) in GERAETE else [(PILLE, 'zu runde Ecke')])
    return [f'{p or "baukasten"}/{datei}:{i} {was}' for i, zeile in enumerate(text.split('\n'), 1) for muster, was in regeln if muster.search(zeile)]
with ThreadPoolExecutor(8) as pool:
    funde = [f for liste in pool.map(oberflaeche, [(p, d) for p, dateien in OBERFLAECHE for d in dateien.split()]) for f in liste]
pruefe('Alle Apps: ein Design, keine Emojis und keine Pillen', funde, set(), 'VERTRAG.md „Ein Design“: Zeichen aus menue.js, Ecken 8 und 12 px')

# Ein Name und ein Symbol je App: der Katalog gibt den Namen vor, bilder/symbole.mjs das Bild
NAMEN = {'humanmed': ('humanmed', 'manifest'), 'chemie': ('chemie', 'manifest'), 'globus': ('chronoglobe', 'manifest'), 'radio': ('radiotimemachine', 'manifest'),
         'fernseher': ('fernseher', 'manifest'), 'cubeswap': ('cube-swap', 'manifest'), 'sternwarte': ('sternwarte', 'manifest'), 'pathways': ('pathways', 'manifest'), 'koran': ('koran-app', 'manifest'),
         'lernen': ('colab-knowledge-graph', 'learning-app/manifest'), 'bibliothek': ('colab-knowledge-graph', 'bibliothek/manifest')}
anders = [f'{p}: heißt nicht „{katalog[i]["name"]}“' for i, (p, m) in NAMEN.items() if hol(p, m + '.webmanifest')['name'] != katalog[i]['name']]
pruefe('Jede App heißt wie im Katalog', anders, set(), 'Name in der App oder in katalog.json angleichen')

# tsoo.de zeigt jede App der Konsole mit ihrem Namen und Bildern (so fehlte dort einmal die Sternwarte)
start = lies('home', 'index.html')
fehlt = [e['name'] for e in katalog.values() if e.get('app') and not re.search(r'name: "%s", [^\n]*group: "console"' % re.escape(e['name']), start)]
pruefe('tsoo.de zeigt jede App der Konsole', fehlt, set(), 'in home/index.html bei `apps` ergänzen (group "console"), Bilder nach img/shots')
def abdruck(datei):
    p, rest = datei.split('/', 1)
    try: return hashlib.sha256(open(os.path.join(WURZEL, rest), 'rb').read() if p == 'baukasten' else roh(p, rest)).hexdigest()[:16]
    except (FileNotFoundError, urllib.error.HTTPError): return ''
pruefe('Jede App trägt das Symbol der Konsole', [d for d, h in json.loads(eigen('bilder/symbole/stand.json')).items() if abdruck(d) != h],
       set(), 'Symbole nur in bilder/symbole.mjs ändern, dann `node bilder/symbole.mjs`')

# Beide rechnen die Kennung eigener Datensätze aus dem Titel; der Rechenweg muss Zeichen für Zeichen derselbe sein
kern = lambda s, name, var: re.sub(r'\s', '', re.sub(rf'\b{var}\b', 't', re.search(name + r'.*?toString\(36\)', s, re.S)[0].split('{', 1)[1]))
a, b = kern(eigen('lernformat.js'), 'function eigeneKennung', 'titel'), kern(lies('colab-knowledge-graph', 'learning-app/index.html'), 'const ownSlug', 't')
pruefe('eigeneKennung und ownSlug rechnen gleich', set() if a == b else {'verschieden'}, set(), 'lernformat.js und learning-app/index.html angleichen')
print(f"\n{'Nicht in Ordnung: ' + '; '.join(fehler) if fehler else 'Alles passt zusammen'}"); sys.exit(bool(fehler))
