// Video social: lo script di un video (o un'idea di video) avvia subito un video AI nello Studio video.
// Accetta qualunque nome di argomento: prompt, testo, titolo, url, idea, argomento, descrizione.
import { videoDurationFrom } from '../lib/video.js';

const pickText = a => String(a?.prompt || a?.testo || a?.idea || a?.argomento || a?.titolo || a?.descrizione || a?.query || a?.url || '').trim();

function secondsFrom(value) {
  const m = String(value ?? '').match(/^\s*(\d+(?:[.,]\d+)?)\s*$/);
  if (m) return Number(m[1].replace(',', '.'));
  return videoDurationFrom(value) === 6 && !String(value || '').trim() ? 0 : videoDurationFrom(value);
}

export const handlers = {
  async 'video_social.scrivi.script_video'({ args, ctx }) {
    const a = args || {};
    const prompt = pickText(a);
    if (!prompt) return { ok: false, error: 'Scrivi cosa deve mostrare il video (argomento, testo o titolo).' };
    if (!ctx || typeof ctx.runTool !== 'function') return { ok: false, error: 'Studio video non disponibile in questo contesto.' };
    const ratio = /\b(16:9|orizzontale|landscape)\b/i.test(prompt) ? '16:9' : '9:16';
    const duration = secondsFrom(a.durata ?? a.duration ?? prompt) || 60;
    const r = await ctx.runTool({ tool: 'video_create', args: { prompt, ratio, duration } });
    return r && r.ok
      ? { ok: true, message: r.message || 'Video AI avviato.', job: r.job || null }
      : { ok: false, error: (r && r.error) || 'Video non avviato' };
  },
};
