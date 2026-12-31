"""Wo fehlt am meisten? Zählt für jede App, was noch ohne Bild, Video, Ton oder Modell ist.
python3 tests/luecken.py                (liest die Nachbarordner; vorher dort den neuesten Stand holen)
python3 tests/luecken.py --schreiben    trägt den Stand zusätzlich in DATEN.md ein („Gemessener Stand“)
Nur eine Übersicht, keine Prüfung: Was wie gefüllt wird, steht in DATEN.md."""
import atexit, builtins, collections, datetime, glob, json, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
lies = lambda p: json.load(open(p, encoding='utf-8'))

if '--schreiben' in sys.argv:
    zeilen = []
    def print(*a):
        zeilen.append(' '.join(map(str, a))); builtins.print(*a)
    def schreiben():
        datei = 'baukasten/DATEN.md'; text = open(datei, encoding='utf-8').read()
        anfang, ende = '<!-- stand:anfang -->', '<!-- stand:ende -->'
        vorn, rest = text.split(anfang)
        heute = datetime.date.today().strftime('%d.%m.%Y')
        block = f'Stand {heute}, erzeugt von `tests/luecken.py --schreiben`, nicht von Hand ändern.\n\n```\n' + '\n'.join(zeilen).strip() + '\n```'
        open(datei, 'w', encoding='utf-8').write(f'{vorn}{anfang}\n{block}\n{ende}{rest.split(ende)[1]}')
    atexit.register(schreiben)

B = 'colab-knowledge-graph/buecher/'
bilder = lies(B + 'zugaben/bilder-en.json')['pics']
programm = lies('fernseher/programm.json')['sendungen']
P = {s['id']: s for s in programm}
print('BIBLIOTHEK und FERNSEHER (je Buch: Einträge, davon ohne Bild / ohne Video / ohne deutsches Video)')
for e in lies(B + 'index.json')['datasets']:
    paket, ids = e['file'][:-5], [n['id'] for n in lies(B + e['file'])['nodes']]
    bm = bilder.get(e['title'], {})
    ob = sum('n:' + i not in bm for i in ids)
    v = [P[f'{paket}/{i}']['videos'] for i in ids if f'{paket}/{i}' in P]
    print(f'  {paket:32} {len(ids):4}   Bild {ob:4}   Video {sum(not x for x in v):4}   deutsch {sum(not any(w.get("sprache") == "de" for w in x) for x in v):4}')

seite = open('chronoglobe/index.html', encoding='utf-8').read()
D = json.JSONDecoder().raw_decode(seite[seite.index('const DATEN=') + 12:])[0]
def gegend(la, lo):
    if lo < -30: return 'Nordamerika' if la > 15 else 'Latein- und Südamerika'
    if la > 36 and -25 < lo < 45: return 'Europa'
    if 25 < lo < 63 and 12 < la <= 42 and not (la < 32 and lo < 34): return 'Nahost'
    if -36 < la <= 36 and -20 < lo < 52: return 'Afrika'
    if (lo > 110 and la < -10) or lo > 150 or lo < -150: return 'Ozeanien'
    if 60 < lo < 93 and la < 36: return 'Südasien'
    if lo >= 93 and la < 22: return 'Südostasien'
    if lo >= 93: return 'Ostasien'
    return 'Mittel- und Nordasien'
def zaehle(titel, orte):
    C = collections.Counter(gegend(*o) for o in orte)
    print(titel + ': ' + ', '.join(f'{k} {n}' for k, n in sorted(C.items(), key=lambda x: x[1])))
print('\nWELTKARTE (wenig zuerst)')
zaehle('  Ereignisse', [(d['lat'], d['lon']) for d in D])
zaehle('  Feldzüge (Beginn)', [f['weg'][0] for f in lies('chronoglobe/src/feldzuege.json')])

ton = collections.Counter()
for datei in glob.glob('radiotimemachine/data/years/*.json'):
    jahr = int(os.path.basename(datei)[:4])
    ton[jahr // 10 * 10] += sum(x.get('lang') == 'de' for l in lies(datei).values() for x in l)
print('\nRADIO (deutsche Aufnahmen je Jahrzehnt): ' + ', '.join(f'{j}er {n}' for j, n in sorted(ton.items())))
print('CHEMIE (Einträge ohne Molekül, die eins bekommen sollen):', len(lies('baukasten/tests/ohne-molekuel.json')['fehlt noch']))
koerper = sum(len(lies(B + e['file'])['nodes']) for e in lies(B + 'index.json')['datasets'] if e['subject'] == 'koerper')
print('CUBE SWAP (Medizin-Einträge mit 3D-Bild):', sum(map(len, lies('baukasten/inhalte/cubeswap.json')['nur'].values())), 'von', koerper)
