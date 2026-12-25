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
    n.error ? o.nein(Error(n.error.message)) : o.ja(n.result);
  }
}

// Meldungen der Hülle an Module; alles andere, was ein Modul anbietet, ist eine Fähigkeit.
const MELDUNGEN = ['umgebung', 'wert', 'geaendert'];

/**
 * Ein Modul anmelden. Steckt die Seite in einer Hülle, spricht es mit ihr.
 * Läuft sie allein, wird mit `allein` ({module, start}) eine kleine Hülle im selben Fenster gebaut:
 * Das Modul merkt keinen Unterschied. Ohne Hülle und ohne `allein` kommt null zurück.
 */
export async function modul(karte, dienste, { allein } = {}) {
  const hallo = { vertrag:VERTRAG, ...karte, kann:Object.keys(dienste).filter(d => !MELDUNGEN.includes(d)) };
  const los = async leitung => {
    const u = await leitung.frage('hallo', hallo, 5000);
    dienste.umgebung?.(u);
    return Object.assign(leitung, { umgebung:u });
  };
  if (parent !== window) {
    const leitung = new Leitung(n => parent.postMessage(n, '*'), dienste);
    addEventListener('message', ev => { if (ev.source === parent) leitung.empfange(ev.data); });
    try { return await los(leitung); } catch { /* eingebettet, aber nicht in einer Hülle */ }
  }
  if (!allein) return null;
  const { Huelle } = await import('./kern.js');
  const huelle = new Huelle();
  let innen;
  const leitung = new Leitung(n => queueMicrotask(() => innen.leitung.empfange(n)), dienste);
  innen = huelle.steckeLeitung(n => queueMicrotask(() => leitung.empfange(n)), karte.name);
  await los(leitung);
  leitung.huelle = huelle;
  await Promise.allSettled((allein.module ?? []).map(m => huelle.stecke(m)));
  huelle.addEventListener('gewaehlt', ev => innen.zeige([ev.detail.id]).catch(console.error));
  if (allein.start) huelle.waehle(decodeURIComponent(location.hash.slice(1)) || allein.start);
  return leitung;
}
