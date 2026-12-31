# Come aggiungere una skill

Una skill è una voce del catalogo (`skills/catalog.js`) più, se esiste, una funzione che la esegue (`skills/<categoria>.js`).

## 1. Voce nel catalogo
In `skills/catalog.js` ogni categoria ha:
- `verbs`: le azioni (es. `cerca`, `apri`, `backup`).
- `objects`: gli oggetti (es. `documenti`, `foto`, `cpu`).
- `perm`: il permesso di ogni azione (`lettura`, `scrittura`, `azione`, `admin`, `esterna`).

L'id di una skill è `categoria.azione.oggetto` (es. `file.cerca.documenti`).
Ogni combinazione azione + oggetto crea una skill. Lo stato di base è `da_fare`.

## 2. Handler
In `skills/<categoria>.js` esporta un oggetto `handlers`:

```js
export const handlers = {
  'file.cerca.documenti': async (s, args, ctx) => {
    // fai il lavoro e ritorna { ok: true, ... }
    return { ok: true, text: 'Trovati 3 file' };
  },
};
```

Registra la categoria in `skills/handlers.js` se è nuova.
Se esiste un handler, `statusOf()` trasforma la skill da `da_fare` a `funzionante`.

## 3. Test
Aggiungi un controllo in `skills/test.mjs` e lancia:

```bash
node skills/test.mjs
```

## 4. Uso
- Il router (`skills/router.js`) propone a ULTRON solo le skill `funzionante` e attive.
- Nel pannello **Skill** dell'interfaccia puoi attivare/disattivare una skill e metterla nei preferiti.
- I file di stato stanno in `memory/skills.json` (ignorato da Git).
