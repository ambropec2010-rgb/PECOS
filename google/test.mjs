// Test del collegamento locale a Google: OAuth e chiamate Gmail/Calendar con fetch finto.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-google-'));
process.env.ULTRON_SKILLS_DIR = tmp;
process.env.ULTRON_GOOGLE_REDIRECT_URI = 'http://127.0.0.1:7777/api/google/callback';

const calls = [];
let routes = [];
function reply(status, body, headers = {}) {
  const hs = Object.fromEntries(Object.entries(headers || {}).map(([k, v]) => [String(k).toLowerCase(), v]));
  return {
    ok: status >= 200 && status < 300, status,
    headers: { get: k => hs[String(k).toLowerCase()] ?? null },
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body ?? '')), json: async () => body,
  };
}
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  calls.push({ url: u, method: opts.method || 'GET', body: opts.body, headers: opts.headers || {} });
  const hit = routes.find(r => r.match(u, opts));
  if (!hit) return reply(404, { error: { message: 'no route ' + u } });
  const out = typeof hit.reply === 'function' ? hit.reply(u, opts) : hit.reply;
  const wrapped = out && typeof out === 'object' && ('body' in out || 'status' in out || 'headers' in out);
  return wrapped ? reply(out.status || 200, out.body ?? {}, out.headers || {}) : reply(200, out);
};
const on = (match, res) => { routes.push({ match: typeof match === 'string' ? u => u.includes(match) : match, reply: res }); };

const g = await import('./index.js');

let pass = 0;
function ok(cond, name) {
  if (!cond) { console.error('FAIL:', name); process.exit(1); }
  pass++;
}

// 1. Prima della configurazione
ok(g.status().configured === false && g.status().connected === false, 'stato iniziale vuoto');
ok(g.beginAuth().ok === false, 'beginAuth senza configurazione fallisce');

// 2. Configurazione
ok(g.configure({ clientId: 'abc', clientSecret: 'x' }).ok === false, 'client id non valido rifiutato');
ok(g.configure({ clientId: 'abc.apps.googleusercontent.com', clientSecret: '' }).ok === false, 'client secret vuoto rifiutato');
ok(g.configure({ clientId: 'abc.apps.googleusercontent.com', clientSecret: 's3cr3t' }).ok === true, 'configurazione salvata');
ok(g.status().configured === true && g.status().connected === false, 'configurato ma non collegato');

// 3. URL di autorizzazione
const a = g.beginAuth();
ok(a.ok === true && a.url.startsWith('https://accounts.google.com/o/oauth2/v2/auth'), 'url autorizzazione');
const au = new URL(a.url);
ok(au.searchParams.get('client_id') === 'abc.apps.googleusercontent.com', 'client_id nell url');
ok(au.searchParams.get('redirect_uri') === 'http://127.0.0.1:7777/api/google/callback', 'redirect_uri');
ok(au.searchParams.get('access_type') === 'offline' && au.searchParams.get('prompt') === 'consent', 'accesso offline');
ok(au.searchParams.get('response_type') === 'code', 'response_type code');
ok(/gmail\.readonly/.test(au.searchParams.get('scope')) && /gmail\.send/.test(au.searchParams.get('scope')) && /calendar/.test(au.searchParams.get('scope')), 'scope Gmail e Calendar');
ok(/\/auth\/youtube\b/.test(au.searchParams.get('scope')), 'scope YouTube richiesto');
ok((au.searchParams.get('state') || '').length >= 16, 'state casuale');

// 4. Callback con state sbagliato / senza codice
ok((await g.completeAuth('code1', 'nope')).ok === false, 'state sbagliato rifiutato');
ok((await g.completeAuth('', au.searchParams.get('state'))).ok === false, 'codice vuoto rifiutato');

// 5. Callback valido (serve un nuovo state perche il precedente e stato consumato)
const b = g.beginAuth();
const st2 = new URL(b.url).searchParams.get('state');
let tokenReply = { access_token: 'tok1', expires_in: 3600, refresh_token: 'ref1', scope: 'openid email https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/youtube' };
on('oauth2.googleapis.com/token', (u, o) => {
  const f = new URLSearchParams(String(o.body || ''));
  if (f.get('grant_type') === 'authorization_code') return { body: tokenReply };
  if (f.get('grant_type') === 'refresh_token') return { body: { access_token: 'tok2', expires_in: 3600 } };
  return { status: 400, body: { error: 'bad_grant' } };
});
on('openidconnect.googleapis.com/v1/userinfo', { body: { email: 'capo@example.it' } });
const done = await g.completeAuth('code-ok', st2);
ok(done.ok === true && done.email === 'capo@example.it', 'collegamento riuscito con email');
ok(g.status().connected === true && g.status().email === 'capo@example.it', 'stato collegato');
ok(g.status().youtube === true, 'stato YouTube autorizzato');
const gfile = JSON.parse(fs.readFileSync(path.join(tmp, 'google.json'), 'utf8'));
ok(gfile.refresh_token === 'ref1' && gfile.clientSecret === 's3cr3t', 'token e segreti salvati solo in locale');
const integ = JSON.parse(fs.readFileSync(path.join(tmp, 'integrations.json'), 'utf8'));
ok(integ.google.connected === true && integ.google.account === 'capo@example.it', 'integrations.json aggiornato');
const tokCall = calls.find(c => c.url.includes('oauth2.googleapis.com/token'));
ok(new URLSearchParams(tokCall.body).get('redirect_uri') === 'http://127.0.0.1:7777/api/google/callback', 'redirect_uri nello scambio del codice');
ok(tokCall.body.includes('code-ok'), 'codice mandato a Google');

// 6. Token scaduto: refresh automatico
fs.writeFileSync(path.join(tmp, 'google.json'), JSON.stringify({ ...gfile, expires_at: Date.now() - 1000 }), 'utf8');
g._reset();
routes = [];
on('oauth2.googleapis.com/token', (u, o) => {
  const f = new URLSearchParams(String(o.body || ''));
  if (f.get('grant_type') === 'refresh_token') return { body: { access_token: 'tok-new', expires_in: 3600 } };
  return { status: 400, body: { error: 'unexpected' } };
});
on('gmail.googleapis.com/gmail/v1/users/me/messages?', { body: { messages: [{ id: 'm1' }, { id: 'm2' }] } });
on(u => /messages\/m1\?format=metadata/.test(u), { body: { id: 'm1', threadId: 't1', labelIds: ['INBOX', 'UNREAD'], snippet: '  Ciao   sono   Mario ', payload: { headers: [{ name: 'From', value: 'Mario Rossi <mario@example.it>' }, { name: 'To', value: 'capo@example.it' }, { name: 'Subject', value: 'Preventivo' }, { name: 'Date', value: 'Fri, 26 Dec 2026 10:00:00 +0100' }] } } });
on(u => /messages\/m2\?format=metadata/.test(u), { body: { id: 'm2', threadId: 't2', labelIds: ['INBOX'], snippet: 'Fattura', payload: { headers: [{ name: 'From', value: 'info@fornitore.it' }, { name: 'Subject', value: 'Fattura 12' }] } } });

// 7. Elenco email
calls.length = 0;
const list = await g.gmailList({ query: 'is:unread', max: 5 });
ok(list.ok === true && list.count === 2, 'gmailList restituisce 2 email');
ok(list.emails[0].from === 'Mario Rossi <mario@example.it>' && list.emails[0].subject === 'Preventivo', 'mittente e oggetto');
ok(list.emails[0].unread === true && list.emails[1].unread === false, 'letto/non letto');
ok(list.emails[0].snippet === 'Ciao sono Mario', 'snippet ripulito');
const refreshCall = calls.find(c => c.url.includes('oauth2.googleapis.com/token'));
ok(refreshCall && String(refreshCall.body).includes('grant_type=refresh_token'), 'refresh token usato quando scade');
const listCall = calls.find(c => c.url.includes('/messages?'));
ok(listCall.url.includes('q=is%3Aunread') && listCall.url.includes('maxResults=5'), 'query e limite passati a Gmail');
ok(listCall.headers.authorization === 'Bearer tok-new', 'token aggiornato usato nella chiamata');

// 8. Lettura di una email
on(u => /messages\/m9\?format=full/.test(u), {
  body: {
    id: 'm9', threadId: 't9', labelIds: ['INBOX'], snippet: 'Ecco il preventivo',
    payload: {
      mimeType: 'multipart/mixed',
      headers: [{ name: 'From', value: 'Mario <mario@example.it>' }, { name: 'To', value: 'capo@example.it' }, { name: 'Cc', value: 'studio@example.it' }, { name: 'Subject', value: 'Preventivo' }, { name: 'Date', value: 'Fri, 26 Dec 2026 10:00:00 +0100' }],
      parts: [
        { mimeType: 'multipart/alternative', parts: [
          { mimeType: 'text/plain', body: { data: Buffer.from('Ciao, ecco il preventivo.').toString('base64url') } },
          { mimeType: 'text/html', body: { data: Buffer.from('<p>Ciao</p>').toString('base64url') } },
        ] },
        { mimeType: 'application/pdf', filename: 'preventivo.pdf', body: { size: 1234, attachmentId: 'att1' } },
      ],
    },
  },
});
const read = await g.gmailRead({ id: 'm9' });
ok(read.ok === true && read.email.body === 'Ciao, ecco il preventivo.', 'corpo email letto');
ok(read.email.attachments.length === 1 && read.email.attachments[0].filename === 'preventivo.pdf', 'allegato elencato');
ok(read.email.cc === 'studio@example.it', 'cc presente');
ok((await g.gmailRead({})).ok === false, 'lettura senza id rifiutata');

// 9. Costruzione messaggio
const raw = g.buildRawEmail({ from: 'capo@example.it', to: 'mario@example.it', subject: 'Ciao è un test', body: 'Prima riga\nSeconda riga' });
ok(raw.includes('To: mario@example.it') && raw.includes('From: capo@example.it'), 'intestazioni destinatario e mittente');
ok(raw.includes('Subject: =?UTF-8?B?'), 'oggetto con accenti codificato');
ok(!/[\r\n]Subject:.*[\r\n]Bcc:/i.test(raw), 'niente iniezione di intestazioni');
ok(Buffer.from(raw.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString('utf8').includes('Seconda riga'), 'corpo codificato in base64');

// 10. Invio email
on('gmail.googleapis.com/gmail/v1/users/me/messages/send', (u, o) => {
  const body = JSON.parse(o.body || '{}');
  return { body: { id: 'sent1', threadId: 't1', _len: body.raw ? body.raw.length : 0 } };
});
calls.length = 0;
ok((await g.gmailSend({ to: 'non-valido', subject: 'x', body: 'y' })).ok === false, 'destinatario non valido rifiutato');
ok(calls.length === 0, 'nessuna chiamata a Gmail con destinatario non valido');
const sent = await g.gmailSend({ to: 'mario@example.it', subject: 'Preventivo ok', body: 'Buongiorno,\nconfermo il preventivo.' });
ok(sent.ok === true && sent.id === 'sent1' && sent.to === 'mario@example.it', 'invio riuscito');
const sendCall = calls.find(c => c.url.endsWith('/messages/send'));
const sendBody = JSON.parse(sendCall.body);
const decoded = Buffer.from(sendBody.raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
ok(decoded.includes('To: mario@example.it') && decoded.includes('Subject: Preventivo ok'), 'messaggio inviato con destinatario e oggetto');
const rawBody = decoded.split('\r\n\r\n')[1].replace(/\r\n/g, '');
ok(Buffer.from(rawBody, 'base64').toString('utf8') === 'Buongiorno,\r\nconfermo il preventivo.', 'corpo presente nel messaggio inviato');
const log = fs.readFileSync(path.join(tmp, 'actions.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
ok(log.some(x => x.skill === 'google.gmail_send' && x.ok === true && x.confirmed === true), 'invio registrato nel registro azioni');
ok(!log.some(x => x.skill === 'google.gmail_send' && x.ok === false && /non-valido/.test(JSON.stringify(x))), 'tentativo rifiutato non registrato come invio');

// 11. Calendario: elenco
on('calendar/v3/calendars/primary/events?', (u, o) => ({ body: { items: [
  { id: 'e1', summary: 'Chiamata cliente', start: { dateTime: '2026-12-27T15:00:00+01:00' }, end: { dateTime: '2026-12-27T16:00:00+01:00' }, location: 'Ufficio', htmlLink: 'https://calendar.google.com/event?eid=e1' },
  { id: 'e2', summary: 'Scadenza', start: { date: '2026-12-28' }, end: { date: '2026-12-29' } },
] } }));
calls.length = 0;
const cl = await g.calendarList({ max: 4, query: 'cliente' });
ok(cl.ok === true && cl.count === 2, 'calendarList restituisce 2 eventi');
ok(cl.events[0].summary === 'Chiamata cliente' && cl.events[0].allDay === false, 'evento con orario');
ok(cl.events[1].allDay === true && cl.events[1].start === '2026-12-28', 'evento tutto il giorno');
const clCall = calls.find(c => c.url.includes('calendar/v3'));
ok(clCall.url.includes('singleEvents=true') && clCall.url.includes('maxResults=4') && clCall.url.includes('q=cliente'), 'parametri calendario');
ok(clCall.url.includes('timeMin=') && clCall.url.includes('timeMax='), 'intervallo date presente');

// 12. Calendario: nuovo evento
on(u => u.endsWith('calendar/v3/calendars/primary/events'), (u, o) => ({ body: { id: 'ev1', summary: 'Call cliente', start: { dateTime: '2026-12-27T15:00:00+01:00' }, end: { dateTime: '2026-12-27T16:00:00+01:00' }, htmlLink: 'https://calendar.google.com/event?eid=ev1' } }));
calls.length = 0;
ok((await g.calendarCreate({ summary: 'Call', start: 'non-data' })).ok === false, 'data non valida rifiutata');
ok((await g.calendarCreate({ summary: '', start: '2026-12-27T15:00:00' })).ok === false, 'titolo mancante rifiutato');
ok(calls.length === 0, 'nessuna chiamata con evento non valido');
const created = await g.calendarCreate({ summary: 'Call cliente', start: '2026-12-27T15:00:00', description: 'Preventivo', location: 'Online' });
ok(created.ok === true && created.id === 'ev1', 'evento creato');
const createCall = calls.find(c => c.method === 'POST' && c.url.endsWith('/events'));
const evBody = JSON.parse(createCall.body);
ok(evBody.summary === 'Call cliente', 'titolo evento');
ok(evBody.start.dateTime === '2026-12-27T15:00:00' && evBody.start.timeZone === 'Europe/Rome', 'ora italiana senza fuso');
ok(evBody.end.dateTime === '2026-12-27T16:00:00' && evBody.end.timeZone === 'Europe/Rome', 'fine = un ora dopo');
const created2 = await g.calendarCreate({ summary: 'Giornata intera', start: '2026-12-28' });
ok(created2.ok === true, 'evento tutto il giorno creato');
const evBody2 = JSON.parse(calls.filter(c => c.method === 'POST' && c.url.endsWith('/events'))[1].body);
ok(evBody2.start.date === '2026-12-28' && evBody2.end.date === '2026-12-29', 'fine tutto il giorno = giorno dopo');

// 12b. YouTube: canale, video, ricerca
on(u => u.includes('youtube/v3/channels?'), { body: { items: [{ id: 'UC1', snippet: { title: 'Canale di prova', description: '  desc  ' }, statistics: { subscriberCount: '12', videoCount: '3', viewCount: '456' }, contentDetails: { relatedPlaylists: { uploads: 'UU1' } } }] } });
on(u => u.includes('youtube/v3/playlistItems?'), { body: { items: [{ snippet: { resourceId: { videoId: 'v1' } } }] } });
on(u => /youtube\/v3\/videos\?part=snippet,status,statistics&id=v1/.test(u), { body: { items: [{ id: 'v1', snippet: { title: 'Primo video', publishedAt: '2026-12-01T10:00:00Z', description: 'desc' }, status: { privacyStatus: 'private' }, statistics: { viewCount: '10', likeCount: '2', commentCount: '1' } }] } });
calls.length = 0;
const ych = await g.youtubeChannel();
ok(ych.ok === true && ych.channel.title === 'Canale di prova' && ych.channel.subscribers === 12 && ych.channel.uploadsPlaylist === 'UU1', 'canale YouTube letto');
const yv = await g.youtubeVideos({ max: 5 });
ok(yv.ok === true && yv.count === 1 && yv.videos[0].title === 'Primo video' && yv.videos[0].privacy === 'private' && yv.videos[0].views === 10, 'video YouTube elencati');
const plCall = calls.find(c => c.url.includes('playlistItems'));
ok(plCall.url.includes('playlistId=UU1') && plCall.url.includes('maxResults=5'), 'parametri playlist YouTube');
on(u => u.includes('youtube/v3/search?'), { body: { items: [{ id: { videoId: 'abc' }, snippet: { title: 'Video trovato', channelTitle: 'Altro canale', publishedAt: '2026-11-01T10:00:00Z' } }] } });
calls.length = 0;
ok((await g.youtubeSearch({})).ok === false, 'ricerca vuota rifiutata');
ok(calls.length === 0, 'nessuna chiamata con ricerca vuota');
const ys = await g.youtubeSearch({ query: 'musica lofi', max: 3 });
ok(ys.ok === true && ys.videos[0].videoId === 'abc' && ys.videos[0].title === 'Video trovato' && ys.videos[0].link.includes('watch?v=abc'), 'ricerca YouTube');

// 12c. YouTube: caricamento (privato di base) e modifica
const vidFile = path.join(tmp, 'clip.mp4');
fs.writeFileSync(vidFile, Buffer.from('0123456789'));
calls.length = 0;
ok((await g.youtubeUpload({ file: vidFile, title: '' })).ok === false, 'titolo mancante rifiutato');
ok((await g.youtubeUpload({ file: path.join(tmp, 'manca.mp4'), title: 'x' })).ok === false, 'file mancante rifiutato');
ok((await g.youtubeUpload({ file: vidFile, title: 'x', privacy: 'boh' })).ok === false, 'privacy non valida rifiutata');
ok((await g.youtubeUpload({ file: path.join(tmp, 'azione.exe'), title: 'x' })).ok === false, 'formato non video rifiutato');
ok(calls.length === 0, 'nessuna chiamata con upload non valido');
const upLoc = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=up1';
on(u => u.includes('upload/youtube/v3/videos?uploadType=resumable') && u.includes('part=snippet,status'), { status: 200, headers: { location: upLoc }, body: {} });
on((u, o) => u === upLoc && (o.method || 'GET') === 'PUT', { body: { id: 'vid1', snippet: { title: 'Clip di prova' }, status: { privacyStatus: 'private' } } });
const upRes = await g.youtubeUpload({ file: vidFile, title: 'Clip di prova', description: 'descrizione', tags: ['test', ' demo '] });
ok(upRes.ok === true && upRes.id === 'vid1' && upRes.privacy === 'private' && upRes.link.includes('watch?v=vid1'), 'upload YouTube riuscito e privato di base');
const initCall = calls.find(c => c.method === 'POST' && c.url.includes('uploadType=resumable'));
const initBody = JSON.parse(initCall.body);
ok(initBody.snippet.title === 'Clip di prova' && initBody.snippet.description === 'descrizione' && initBody.snippet.tags.length === 2, 'titolo, descrizione e tag nel caricamento');
ok(initBody.status.privacyStatus === 'private', 'privacy privata di base');
ok(initCall.headers['x-upload-content-length'] === '10' && initCall.headers['x-upload-content-type'] === 'video/mp4', 'dimensioni e tipo file nel caricamento');
const putCall = calls.find(c => c.method === 'PUT' && c.url === upLoc);
ok(putCall && putCall.headers['content-type'] === 'video/mp4' && String(putCall.body).includes('0123456789'), 'file video inviato con PUT');
const ylog = fs.readFileSync(path.join(tmp, 'actions.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
ok(ylog.some(x => x.skill === 'google.youtube_upload' && x.ok === true && x.confirmed === true), 'caricamento registrato nel registro azioni');
on((u, o) => u.includes('youtube/v3/videos?part=snippet,status&id=vid1') && (o.method || 'GET') === 'GET', { body: { items: [{ id: 'vid1', snippet: { title: 'Clip di prova', description: 'descrizione', categoryId: '22', tags: ['test'] }, status: { privacyStatus: 'private' } }] } });
on((u, o) => u.endsWith('youtube/v3/videos?part=snippet,status') && (o.method || 'GET') === 'PUT', { body: { id: 'vid1', snippet: { title: 'Nuovo titolo' }, status: { privacyStatus: 'public' } } });
const upVid = await g.youtubeUpdate({ id: 'vid1', title: 'Nuovo titolo', privacy: 'public' });
ok(upVid.ok === true && upVid.privacy === 'public' && upVid.title === 'Nuovo titolo', 'aggiornamento video YouTube');
ok((await g.youtubeUpdate({ id: 'vid1' })).ok === false, 'modifica vuota rifiutata');
ok((await g.youtubeUpdate({ id: 'vid1', privacy: 'boh' })).ok === false, 'privacy non valida nella modifica rifiutata');

// 13. Prompt per il modello
const prompt = g.promptFor();
ok(/Google è collegato/.test(prompt) && /gmail_list/.test(prompt) && /gmail_send/.test(prompt) && /calendar_create/.test(prompt), 'prompt Gmail e Calendar quando collegato');
ok(/conferma/.test(prompt), 'il prompt ricorda la conferma prima di inviare');
ok(/youtube_upload/.test(prompt) && /youtube_videos/.test(prompt) && /youtube_update/.test(prompt), 'prompt YouTube quando autorizzato');

// 14. Scollegamento
on('oauth2.googleapis.com/revoke', (u, o) => ({ body: {} }));
calls.length = 0;
const disc = await g.disconnect();
ok(disc.ok === true && g.status().connected === false, 'scollegamento');
ok(g.status().configured === true, 'Client ID e secret restano dopo lo scollegamento');
const gfile2 = JSON.parse(fs.readFileSync(path.join(tmp, 'google.json'), 'utf8'));
ok(!gfile2.refresh_token && !gfile2.access_token, 'token locali cancellati');
const integ2 = JSON.parse(fs.readFileSync(path.join(tmp, 'integrations.json'), 'utf8'));
ok(integ2.google.connected === false, 'integrations.json aggiornato allo scollegamento');
ok(calls.some(c => c.url.includes('oauth2.googleapis.com/revoke')), 'revoca chiesta a Google');
ok(/Collega Google/.test(g.promptFor()), 'prompt indica di collegare Google quando scollegato');

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`google: ${pass} controlli superati`);
