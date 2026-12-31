// Mappa id -> funzione. Ogni categoria con skill implementate aggiunge qui i suoi handler.
import { handlers as gestione } from './gestione.js';
import { handlers as file } from './file.js';
import { handlers as mondo } from './mondo.js';
import { handlers as sistema } from './sistema.js';
import { handlers as automazioni } from './automazioni.js';
import { handlers as media } from './media.js';
import { handlers as app } from './app.js';
import { handlers as privacy } from './privacy.js';
import { handlers as sicurezza } from './sicurezza.js';
import { handlers as video } from './video.js';
import { handlers as vita } from './vita.js';

export const HANDLERS = {
  ...gestione,
  ...file,
  ...mondo,
  ...sistema,
  ...automazioni,
  ...media,
  ...app,
  ...privacy,
  ...sicurezza,
  ...video,
  ...vita,
};
