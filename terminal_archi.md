# Architecture du terminal

Une seule façon de rendre : le terminal rend les pages du site. Écrire une page du site,
c'est écrire son écran terminal — rien n'est dupliqué, et les couleurs du terminal sont
littéralement celles du CSS.

Le terminal est **greffé**, pas cousu : le dossier `terminal/` est un module Nuxt, il enregistre
son propre dossier serveur et ne connaît aucun chemin, aucune classe et aucune couleur du site.
Le site de ce dépôt ne l'utilise que par quatre lignes de `nuxt.config.ts`. Pour implanter le
terminal sur un autre site : `terminal/README.md`.

```mermaid
flowchart TD
  A["curl -sL …/journal"] --> B{"terminal/serveur/middleware/terminal.ts<br/>Accept + User-Agent"}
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
| `terminal/serveur/utils/palette.ts` | hex → code SGR 256, **chaîne vide si la valeur n'est pas un hex** (jamais `38;5;NaN`). Aucune couleur n'est recopiée. Contient `estVoyante` pour décider si l'accent du site est assez voyant pour la barre de pages. |
| `terminal/serveur/utils/text.ts` | `terminalSansAnsi`, `terminalPadded`, `terminalCoupe` — la garantie de largeur |
| `terminal/serveur/utils/client.ts` | négociation `Accept` + `User-Agent`, `?format=txt/html` |
| `terminal/tests/` | `palette.ts` (lecteur vs CSS réel), `test-terminal.sh` (batterie de mesures) |
| `server/routes/pieces.post.ts` | **côté site** : l'action partagée, texte pour curl, JSON pour le site |

Les exports des `utils` d'un dossier scanné par Nitro sont auto‑importés dans tout le serveur de
l'app hôte : tous les noms du terminal sont préfixés `terminal*` pour ne rien écraser chez le
site.

## Trois règles à ne pas casser

- `npm run build` **ne vérifie pas les types** (vite/esbuild les ignorent) : `npm run typecheck`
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

## Planche d'essai : `/defis/exemple`

La page `/defis/exemple` sert de référence : panneaux `.panel` (bordure, fond `var(--surface)`),
texte `.lead` (`var(--muted)`), titre `.periode` (demi-gras), classe `.maj` (majuscules),
`.sou` (souligné), bouton `.btn` (fond `var(--accent-soft)`). Elle permet de vérifier que le
lecteur CSS retrouve ces règles.

| déclaré dans le CSS (exemple.vue) | rendu terminal |
| --- | --- |
| `border: 1px solid var(--border)` | cadre box-drawing, 1re ligne du bloc en titre |
| `color: var(--muted)` → `#71717a` | code SGR 256 (gris) |
| `font-weight: 600` sur `.periode` | gras (seuil ≥ 600) |
| `text-transform: uppercase` sur `.maj` | majuscules, codes ANSI intacts |
| `text-decoration: underline` sur `.sou` | `\x1b[4m` |
| `background: var(--surface)` | aucun effet (seul le texte est coloré) |

`/defis/exemple` : panneaux rendus en cadres, 0 balise HTML, largeurs respectées.

## Coûts mesurés (serveur local, `NITRO_PRESET=node-server`)

Conversion seule : 11 ms pour 22,8 ko de HTML, lecture CSS comprise (1,8 ms pour 3,4 ko).
Self-fetch interne + conversion : ~40 ms de CPU, 16–18 ms mesurés sur une requête, ~1 ms sur la
copie en cache. Page casino : ~160 lignes, ≈600 codes SGR, cadres box-drawing.
Assets (`/_nuxt/*.js`) : servis en `text/javascript`, `/api/pieces` en `application/json` — le
terminal ne les touche pas.

## Barre de pages : couleur de la page active

La page visitée dans la barre du bas est rendue en **gras + couleur voyante**.
- Si le site déclare un `--accent` **saturé (≥ 0,75) et à l'écart de luminosité > 0,15 de l'encre**, on l'utilise.
- Sinon **fallback orange ANSI 208** (`\x1b[38;5;208m`, #ff8700) codé en dur dans `vers-terminal.ts`. Ce fallback satisfait lui‑même la règle : saturation 1,0, écart de luminosité 0,37.
- Le critère est la saturation, pas la luminosité absolue : l'or sable `#c99b42` du casino (0,67) a la teinte du beige d'encre et ne ressort pas, l'orange vif oui.
- Les autres pages restent en `--muted` (ou défaut terminal).
- Voir `terminal/serveur/utils/palette.ts` (`estVoyante`) et `terminal/serveur/utils/vers-terminal.ts` (`barreDePages`, `ORANGE_SECOURS`).

## Images : copies texte prérendues

Une `<img>` ne peut pas être rendue à la requête : décoder une JPEG et la pixeliser coûte des
dizaines de millisecondes et des centaines de kilo-octets, dans un isolate payé au milliseconde.
Elle est donc rendue depuis un fichier texte **prérendu à la main, avant le déploiement** :

```
npm run pixel        # outillage/pixeliser.mjs, appelle chafa
```

Le script parcourt les images suivies par git et écrit dans `outillage/pixels/` une copie par
image + `index.ts`, la table `src de l'image → copie`. Le module ne fait que lire cette table
(option `pixels` de `nuxt.config.ts`) : rien n'est calculé à la requête. `chafa` vient du
`flake.nix` ; `CHAFA=/chemin/vers/chafa` indique le binaire ailleurs.

Commande de rendu, et pourquoi :

```
chafa -f symbols --symbols braille --fg-only -c 256 -O 5 -s 80x20 --stretch \
      --label off --probe off --polite on image.jpg
```

- **`--symbols braille`** : 1 cellule = 2×2 pixels, une ligne de texte vaut deux lignes d'image ;
- **`--fg-only`** : aucun code de couleur de fond. Le terminal du visiteur garde son thème ; un
  fond imposé par l'image rendrait le texte illisible sur un thème clair ;
- **`-c 256`** : codes indexés 256 couleurs, pas de 24 bits — un terminal ancien affiche quand
  même l'image, avec moins de teintes. `-c full` (24 bits) émet 32 K de codes par image ;
- **`--stretch`** : remplit les 80×20, aspect ignoré. C'est une bannière, pas une miniature
  fidèle ;
- **`--probe off --polite on`** : sortie déterministe sans terminal, aucun code de positionnement
  du curseur dans le fichier.

Mesures sur `public/images/casino-exterior.jpg` (768×1376, 748 K) : copie de 14 K, 80×20,
`/defis/casino` passe de 22 à 41 lignes (SGR 930), largeur maximale 80 colonnes, 0 balise HTML,
cache 17 ms. Le script auto-contrôle ces trois garanties (largeur, absence de fond, absence de
24 bits) et sort en code 1 si l'une manque.

## Iframes : la page appelée remplace le cadre

Un `<iframe>` est une fenêtre de navigateur, et les jeux du site sont des canvas en
`<ClientOnly>` : le terminal n'a rien à en tirer. `terminal/serveur/middleware/terminal.ts`
repère donc les `<iframe src="/…">` de la page rendue, relance le même appel interne sur chaque
adresse en client texte, et donne les textes au formateur `cadre` de `vers-terminal.ts`, qui les
insère à la place du cadre (bloc `isPre`, texte verbatim).

- **Profondeur 1** : la requête interne porte l'en-tête `x-terminal-cadre: 1`, la page appelée ne
  réinsère pas les siennes. Sans cette garde, deux pages qui s'encadrent l'une l'autre appellent
  le serveur jusqu'à l'épuisement.
- Les réponses insérées ne passent pas par le cache (elles sont le composant d'une page qui y
  passe), les pages seules oui : première requête du `/journal` 230 ms, les suivantes 4 ms.
- La barre de navigation de la page insérée est coupée, sinon le texte porté en contient deux.
- Adresse extérieure (autre site) non récupérée : le formateur imprime l'adresse, seule trace
  utile pour un client texte.

Mesuré sur `/journal` : 100 → **154 lignes**, le cadre du casino porte la copie texte du casino,
celui du casse-briques la copie de `CasseBrique.jpg`, l'iframe laser-game imprime
`┌ https://laser-game.jesse-veluz.fr ───`. La copie d'image fait 80 colonnes, l'intérieur d'un
cadre en laisse 76 : l'image est rognée de 4 colonnes dans un cadre.


