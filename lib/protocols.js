// Protocolli di Emergenza con parola chiave (#125): Privacy, Casa, Lavoro, Cinema.
export const PROTOCOLS = [
  { id: 'privacy', name: 'Protocollo Privacy', description: 'Silenzia audio/notifiche, attiva Gaming DND e schermata riposo/neutra.' },
  { id: 'casa', name: 'Protocollo Casa', description: 'Accende le luci Smart Home (se collegate) e invia il riepilogo del giorno.' },
  { id: 'lavoro', name: 'Protocollo Lavoro', description: 'Apre il Workspace Lavoro, imposta personalità Developer e disattiva DND.' },
  { id: 'cinema', name: 'Protocollo Cinema', description: 'Abbassa le luci Smart Home, attiva DND e modalità silenziosa.' },
];

export async function runProtocol(idOrName, handlers = {}) {
  const q = String(idOrName || '').trim().toLowerCase();
  const proto = PROTOCOLS.find(p => p.id === q || p.name.toLowerCase().includes(q));
  if (!proto) return { ok: false, error: `Protocollo "${idOrName}" non trovato. Usa: ${PROTOCOLS.map(p => p.id).join(', ')}.` };

  const actions = [];
  if (proto.id === 'privacy') {
    if (handlers.setGaming) { handlers.setGaming(true); actions.push('Modalità DND attivata'); }
    if (handlers.setVolume) { await handlers.setVolume(0); actions.push('Audio PC azzerato'); }
    if (handlers.broadcast) { handlers.broadcast({ type: 'protocol', id: 'privacy' }); actions.push('Schermata riposo inviata ai client'); }
  } else if (proto.id === 'casa') {
    if (handlers.smartHome) {
      const r = await handlers.smartHome({ domain: 'light', service: 'turn_on' }).catch(() => ({ ok: false }));
      if (r.ok) actions.push('Luci Smart Home accese');
    }
    if (handlers.setGaming) { handlers.setGaming(false); actions.push('Notifiche riattivate'); }
    if (handlers.notify) { handlers.notify('Bentornato a casa! Protocollo Casa attivo.'); actions.push('Riepilogo inviato'); }
  } else if (proto.id === 'lavoro') {
    if (handlers.setPersona) { handlers.setPersona('dev'); actions.push('Personalità Senior Developer attivata'); }
    if (handlers.runMacro) { await handlers.runMacro('ws_lavoro'); actions.push('Workspace Lavoro aperto'); }
    if (handlers.setGaming) { handlers.setGaming(false); }
  } else if (proto.id === 'cinema') {
    if (handlers.smartHome) {
      const r = await handlers.smartHome({ domain: 'light', service: 'turn_off' }).catch(() => ({ ok: false }));
      if (r.ok) actions.push('Luci Smart Home spente');
    }
    if (handlers.setGaming) { handlers.setGaming(true); actions.push('Modalità DND attivata'); }
    if (handlers.broadcast) { handlers.broadcast({ type: 'protocol', id: 'cinema' }); actions.push('Modalità Cinema attiva'); }
  }

  return { ok: true, protocol: proto.id, name: proto.name, actions };
}
