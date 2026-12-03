# Architecture du terminal

Une seule façon de rendre : le terminal rend les pages du site. Écrire une page du site,
c'est écrire son écran terminal — rien n'est dupliqué, et les couleurs du terminal sont
littéralement celles du CSS.

Le terminal est **greffé**, pas cousu : le dossier `terminal/` est un module Nuxt, il enregistre
son propre dossier serveur et ne connaît aucun chemin, aucune classe et aucune couleur du musee.
Le site de ce dépôt ne l'utilise que par quatre lignes de `nuxt.config.ts`. Pour implanter le
terminal sur un autre site : `terminal/README.md`.

```mermaid
flowchart TD
  A["curl -sL …/site"] --> B{"terminal/serveur/middleware/terminal.ts<br/>Accept + User-Agent"}
  B -->|"UA navigateur"| C["SSR du site → HTML"]
  B -->|"chemin exclu (/api/, /_nuxt/)"| D["JSON et assets intacts"]
  B -->|"POST"| C2["routes du site<br/>server/routes/pieces.post.ts"]
  B -->|"curl"| F{"copie en cache<br/>depuis < 30 s ?"}
  F -->|oui| G["texte déjà prêt"]
  F -->|non| H["localFetch(chemin)<br/>rendu interne, même processus"] --> C
  C --> I["terminal/serveur/utils/vers-terminal.ts<br/>html-to-text"]
  I --> J["feuille-css.ts<br/>CSS inliné lu : couleur, gras,<br/>majuscules, bordures"]
  J --> K["coupe à la largeur reglée"] --> G
  G --> L["texte ANSI, 0 balise"]
```

## Qui fait quoi

| Fichier | Rôle |
| --- | --- |
| `terminal/index.ts` | module Nuxt : options (`largeur`, `cache`, `racine`, `raccourcis`, `exclure`), `addServerScanDir(./serveur)`, alias `terminal-utils/*` |
| `terminal/serveur/middleware/terminal.ts` | négocie le client, self-fetch **interne** (`useNitroApp().localFetch`), cache 30 s par page (Map bornée à 24), raccourcis, exclusions, 404 converti |
| `terminal/serveur/utils/vers-terminal.ts` | `html-to-text` v10 : formateurs bloc/inline/lien qui appliquent ce que la feuille CSS a donné, cadres en box-drawing, `form`/`input`/`button` retirés de la sortie |
| `terminal/serveur/utils/feuille-css.ts` | **lit le CSS inliné dans la réponse du SSR** (2 blocs, ~3,4 ko, 1,8 ms) : par classe et par balise, il retient `color`, `font-weight`, `text-transform`, `text-decoration`, `border`, `border-top`, `border-bottom`, en résolvant les `var()` |
| `terminal/serveur/utils/palette.ts` | hex → code SGR 256, **chaîne vide si la valeur n'est pas un hex** (jamais `38;5;NaN`). Aucune couleur n'est recopiée |
| `terminal/serveur/utils/text.ts` | `terminalSansAnsi`, `terminalPadded`, `terminalCoupe` — la garantie de largeur |
| `terminal/serveur/utils/client.ts` | négociation `Accept` + `User-Agent`, `?format=txt/html` |
| `terminal/tests/` | `palette.ts` (lecteur vs CSS réel), `test-terminal.sh` (batterie de mesures) |
| `server/routes/pieces.post.ts` | **côté site** : l'action partagée, texte pour curl, JSON pour le site |
| `server/utils/musee-ajout.ts` | **côté site** : écriture unique, deux affichages |

Les exports des `utils` d'un dossier scanné par Nitro sont auto‑importés dans tout le serveur de
l'app hôte : tous les noms du terminal sont préfixés `terminal*` pour ne rien écraser chez le
site.

## Trois règles à ne pas casser

- `npm run build` **ne vérifie pas les types** (vite/esbuild les ignore) : `npm run typecheck`
  avant chaque build, sinon un build vert peut cacher un serveur 500.
- Le self-fetch est **interne** (`localFetch`) et porte `user-agent: Mozilla/5.0` +
  `accept: text/html` **sans paramètre** : une requête interne qui annonce du texte se servirait
  elle-même, et un rappel par `localhost` sur workerd tombe dans la fenêtre froide de l'isolate
  (première requête servie avant que Nuxt enregistre ses routes → 404).
- Un 404 est une page : elle est convertie. Seuls les 5xx et les échecs de fetch deviennent
  « Le site n'a pas répondu. », et une réponse d'erreur n'entre jamais en cache.

`bash terminal/tests/test-terminal.sh` rejoue la batterie (codes, 80 colonnes, zéro balise,
`?color=never`, assets et `/api/*` intacts, cache, action visible des deux côtés).
`node terminal/tests/palette.ts` échoue si le lecteur CSS ne trouve plus les bordures et les
couleurs du site réel.

## Planche d'essai : `/defis/lecture-css`

Page de test hors parcours du jury : 7 cadres déclarent chacun un morceau de CSS et sa légende
dit ce que le terminal doit en faire. Elle sert à mesurer ce que le lecteur lit, pas à montrer le
site.

| déclaré dans le CSS | rendu terminal |
| --- | --- |
| `color: var(--accent)`, `#e05555`, `rgb(120,200,60)` | code SGR 256 (81, 174, 113) |
| `font-weight: 300 · 500 · 700 · 900` | gras à partir de 600, rien en dessous |
| `text-transform: uppercase · capitalize · lowercase` | appliqué, **sans toucher aux codes ANSI** |
| `text-decoration: underline`, `font-style: italic`, `line-through` | `\x1b[4m`, `\x1b[3m`, `\x1b[9m` |
| `border: 1px solid · dashed · dotted · double` | cadre box-drawing, 1re ligne du bloc en titre |
| `border-top` / `border-bottom` | filet `─` pleine largeur |
| `border-image: linear-gradient(…)`, `border: 0` | pas de cadre |
| `background` | aucun effet (seul le texte est coloré) |
| `table`, `ul`, `ol`, `dl`, `blockquote`, `pre`, `img` | formatateurs intégrés de html-to-text |
| `style=""` inline, `.legende.compose`, `:hover`, `@media`, `letter-spacing`, `border-radius`, `grid` | **non lus** par le lecteur |

`/defis/lecture-css` : 143 lignes, largeur 80, 135 codes SGR, 0 code cassé, 39 ms.

## Coûts mesurés (serveur local, `NITRO_PRESET=node-server`)

Conversion seule : 11 ms pour 22,8 ko de HTML, lecture CSS comprise (1,8 ms pour 3,4 ko).
Self-fetch interne + conversion : ~40 ms de CPU, 16–18 ms mesurés sur une requête, ~1 ms sur la
copie en cache. Écran du musée : 160 lignes, ≈600 codes SGR, cadres box-drawing.
Assets (`/_nuxt/*.js`) : servis en `text/javascript`, `/api/pieces` en `application/json` — le
terminal ne les touche pas.
