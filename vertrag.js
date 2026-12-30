// Der Vertrag zwischen Modulen und Hülle. Beschreibung: VERTRAG.md
// Nachrichten nach JSON-RPC 2.0: Fragen (mit id, bekommen Antwort) und Meldungen (ohne id), in beide Richtungen.
export const VERTRAG = 1;

/** Eine Leitung zwischen zwei Seiten. Wie die Nachrichten reisen (Fenster, Netz …), weiß nur `senden`. */
export class Leitung {
  #nr = 0; #offen = new Map();
  constructor(senden, dienste) { this.senden = senden; this.dienste = dienste; }
  frage(method, params = {}, frist = 15000) {
    return new Promise((ja, nein) => {
      const id = ++this.#nr;
      const uhr = setTimeout(() => { this.#offen.delete(id); nein(Error(`Keine Antwort auf „${method}“`)); }, frist);
      this.#offen.set(id, { ja, nein, uhr });
      this.senden({ jsonrpc:'2.0', id, method, params });
    });
  }
  melde(method, params = {}) { this.senden({ jsonrpc:'2.0', method, params }); }
  async empfange(n) {
    if (n?.jsonrpc !== '2.0') return;
    if (typeof n.method === 'string') {
      const dienst = Object.hasOwn(this.dienste, n.method) ? this.dienste[n.method] : null;
      const antworte = r => { if (n.id != null) this.senden({ jsonrpc:'2.0', id:n.id, ...r }); };
      if (!dienst) return antworte({ error:{ code:-32601, message:`„${n.method}“ kann ich nicht` } });   // unbekannte Meldungen werden überlesen
      try { antworte({ result:await dienst(n.params ?? {}) ?? {} }); }
      catch (f) { if (n.id == null) console.error(f); antworte({ error:{ code:-32000, message:String(f?.message ?? f) } }); }
      return;
    }
    const o = this.#offen.get(n.id); if (!o) return;
    this.#offen.delete(n.id); clearTimeout(o.uhr);
    n.error ? o.nein(Object.assign(Error(n.error.message ?? 'Fehler'), { abgelehnt:true })) : o.ja(n.result ?? {});
  }
}

// Meldungen der Hülle an Module; alles andere, was ein Modul anbietet, ist eine Fähigkeit.
const MELDUNGEN = ['umgebung', 'wert', 'geaendert', 'drehe'];

/**
 * Ein Modul anmelden. Steckt die Seite in einer Hülle, spricht es mit ihr.
 * Läuft sie allein, wird mit `allein` ({module, start}) eine kleine Hülle im selben Fenster gebaut:
 * Das Modul merkt keinen Unterschied. Ohne Hülle und ohne `allein` kommt null zurück.
 * An der zurückgegebenen Leitung steht `umgebung`, darin auch die `einstellungen` für dieses Modul.
 */
export async function modul(karte, dienste, { allein } = {}) {
  let leitung;
  const alle = { ...dienste, umgebung:u => { leitung.umgebung = u; dienste.umgebung?.(u); } };
  const hallo = { vertrag:VERTRAG, ...karte, kann:Object.keys(dienste).filter(d => !MELDUNGEN.includes(d)) };
  const los = async frist => { alle.umgebung(await leitung.frage('hallo', hallo, frist)); return leitung; };
  if (parent !== window) {
    leitung = new Leitung(n => parent.postMessage(n, '*'), alle);
    const hoere = ev => { if (ev.source === parent) leitung.empfange(ev.data); };
    addEventListener('message', hoere);
    try { return await los(8000); }
    catch (f) { if (f.abgelehnt) throw f; removeEventListener('message', hoere); }   // eingebettet, aber nicht in einer Hülle
  }
  if (!allein) return null;
  const { Huelle } = await import('./kern.js');
  const huelle = new Huelle();
  let innen;   // structuredClone wie beim echten Nachrichtenweg: Beide Seiten sollen nie dasselbe Objekt halten
  leitung = new Leitung(n => { n = structuredClone(n); queueMicrotask(() => innen.leitung.empfange(n)); }, alle);
  innen = huelle.steckeLeitung(n => { n = structuredClone(n); queueMicrotask(() => leitung.empfange(n)); }, karte.name, allein.einstellungen);
  await los(8000);
  leitung.huelle = huelle;
  huelle.addEventListener('gewaehlt', async ev => {
    const t = (await huelle.ansichtenFuer(ev.detail.id))[0];
    if (t) innen.zeige(t.ids, ev.detail.id).catch(console.error);
  });
  const start = decodeURIComponent(location.hash.slice(1)) || allein.start;
  await Promise.all((allein.module ?? []).map(m => huelle.stecke(typeof m === 'string' ? { adresse:m } : m)));
  if (start) setTimeout(() => huelle.waehle(start, null, 15000));   // erst wenn das Modul seine Leitung in der Hand hat
  return leitung;
}
