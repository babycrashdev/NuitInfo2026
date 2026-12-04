# Terminal texte pour curl — greffe pour un site Nuxt

Le dossier `terminal/` rend les pages du site en **texte ANSI, 80 colonnes**, pour un client
texte (`curl`, `wget`, …). Il ne dessine rien lui‑même : il rappelle le rendu serveur (SSR) du
chemin demandé, lit le **CSS du site** dans la réponse, et applique couleur, gras, italique,
soulignement, casse, bordures (box‑drawing) et filets. Zéro balise HTML ne sort pour un client
texte. Le site, lui, n'est jamais touché : un navigateur reçoit du HTML, comme avant.

## Implantation

1. Copier le dossier `terminal/` à la racine du site.
2. `npm install html-to-text` (seule dépendance).
3. Dans `nuxt.config.ts` :

```ts
export default defineNuxtConfig({
  modules: ['./terminal'],
  terminal: {
    racine: '.page',                       // sélecteur du contenu, entete/pied exclus
    raccourcis: { '/accueil': '/' },       // chemins cours du terminal
    pages: ['/', '/defis/casino'],         // barre affichee en bas des pages texte
  },
})
```

4. `curl -sL http://localhost:3000/ma-page`

Rien d'autre à écrire : le module enregistre `terminal/serveur/` comme dossier serveur de Nitro
(`addServerScanDir`) et passe les options au middleware (`useRuntimeConfig().terminal`).

## Options (bloc `terminal:` de `nuxt.config.ts`)

| Option | Défaut | Effet |
| --- | --- | --- |
| `largeur` | `80` | colonnes de l'écran ; les lignes sont coupées à cette largeur, codes ANSI préservés |
| `cache` | `30` | secondes pendant lesquelles une page convertie est resservie ; `0` pour pas de cache |
| `racine` | tout le document | selecteur CSS de la zone à rendre ; sans lui, entête et pied sortent aussi |
| `raccourcis` | `{}` | `{ '/accueil': '/' }` : le terminal sert une page sous un chemin court |
| `pages` | `[]` | barre de navigation affichée en bas des pages texte ; la page servie y est en gras et à la couleur `--accent` du site, les autres en `--muted` ; `[]` = pas de barre |
| `exclure` | `['^/api/', '^/_nuxt/', '\\.(json\|css\|js\|png\|jpg\|svg\|ico\|txt)$']` | regex des chemins laissés au site (API JSON, assets) |
| `pixels` | `'terminal/pixels'` | dossier (relatif à la racine du site) des copies texte des images ; `''` = aucune image rendue |

Paramètres reconnus sur la requête : `?format=txt` (force le texte, utile pour un client qui
annonce `Accept: text/html`), `?format=html` (force le HTML), `?color=never` (texte sans aucun
code ANSI).

## Ce que le terminal sait lire du CSS

`color`, `background-color`, `border`, `border-color`, `border-top`, `border-bottom`,
`font-weight` (≥ 600 → gras), `font-style: italic`, `text-decoration: underline ·
line-through`, `text-transform: uppercase · capitalize · lowercase`, en résolvant les `var()`
de `:root`. Les bordures deviennent des cadres `┌─┐ │ │ └─┘` et les `border-top`/
`border-bottom` des filets pleine largeur. Un lien encadré devient un cadre, un lien de texte
reste en ligne avec son chemin.

Le terminal n'a pas de fond, et ne rend pas les `background-color` : l'encre de base d'une page
est sa couleur de texte (`racine`, puis `body`), et les gris sombres déclarés en `color` y sont
relevés — une page « papier » (journal : fond `#f3ede2`, encre `#181715`) serait sinon invisible
sur un terminal sombre. Un cadre ne colore que ses traits, jamais son contenu. Les quasi-blancs
peu saturés prennent la cellule chaude du cube 6×6×6 : le blanc y sort en crème.

## Limites connues, par écrit

- **Le site doit rendre côté serveur.** Une page rendue seulement dans le navigateur
  (`<ClientOnly>`, `ssr: false`, `definePageMeta({ ssr: false })`, données chargées en
  `onMounted`) est **vide** pour curl. C'est la contrainte n° 1.
- **Nuxt seulement.** Le module vit dans une app Nuxt : il a besoin de Nitro
  (`useNitroApp().localFetch`, apparu dans Nitro 2.12 ; mesuré sur Nitro 2.14 / Nuxt 4.7). Sur
  SvelteKit, Astro ou Express, la recette est la même (négociation d'UA + rendu interne +
  `html-to-text`) mais il faut réécrire le middleware, environ 150 lignes.
- **Un seul niveau de sélecteur.** Le lecteur CSS retient `.classe` et `balise`, pas la cascade,
  pas les sélecteurs composés (`.panel h2`), pas `:hover`/`:focus`, pas `!important`, pas les
  `@media`, `calc()`, `rem`, `em`. Un site en Tailwind rend ses couleurs (classes = noms de
  classes) mais pas sa géométrie.
- **Pas de mise en page.** `html-to-text` ne connaît ni flex, ni grid, ni largeurs : les 80
  colonnes sont un réagencement, pas une copie de la page. Les tableaux sont rendus en texte,
  les images par leur texte alternatif.
- **Largeur des caractères.** La coupe compte les points de code : un emoji ou un idéogramme
  occupe 2 colonnes à l'écran et une ligne coupée à 80 peut déborder de quelques colonnes.
  Mesuré : ce site n'a ni emoji ni CJK, le problème n'existe pas ici.
- **Le CSS lié est lu, s'il est sur le même site.** Les blocs `<style>` inlinés et les
  `<link rel="stylesheet" href="/…css">` sont lus ; un CSS hébergé ailleurs (fonts, CDN) est
  ignoré, comme tout ce qui n'est pas une couleur, un gras, un soulignement, des majuscules ou
  une bordure. Les feuilles lies sont chargees par le meme chemin interne que la page et gardees
  (un nom de fichier Nuxt est empreinte).
- **Le cache vit dans l'isolate.** 30 s par page, par isolate, non partagé : deux isolates
  peuvent afficher deux âges différents de la même page pendant 30 s. Une donnée écrite par
  l'utilisateur est visible en moins de `cache` secondes.
- **Les actions restent du travail de site.** Le terminal ne connaît ni base de données ni
  état partagé. Un site qui veut qu'une action soit visible des deux côtés expose lui‑même un
  `POST` qui répond en texte (`Content-Type: text/plain`) ; voir
  `server/routes/pieces.post.ts` dans ce dépôt.
- **Noms exportés préfixés `terminal`.** Les `utils` d'un dossier scanné sont auto‑importés
  dans tout le serveur de l'app hôte : tout est préfixé (`terminalCoupe`, `terminalSgr`,
  `terminalVersTexte`) pour ne pas entrer en collision avec les noms du site.

## Tests

```
node terminal/tests/palette.ts          # le lecteur CSS trouve-t-il les couleurs du site réel ?
NITRO_PRESET=node-server npm run build  # puis, port 3999 :
bash terminal/tests/test-terminal.sh    # codes, 80 colonnes, 0 balise, assets/API intacts, cache
```

## Images

`<img>` rend la copie texte déclarée dans le dossier `pixels`, sinon son `alt`. Les copies sont
des fichiers texte prérendus, jamais générés à la requête : un isolate serverless n'a ni la
place ni le temps de décoder une image. Voir `outillage/pixeliser.mjs` et la section « Images »
de `terminal_archi.md`.

## Iframes

Un `<iframe>` est une fenêtre de navigateur : le terminal n'en rend rien. Le texte de la page
appelée est donc récupéré par le même appel interne que la page, et inséré à la place du cadre.
Une seule profondeur (la requête interne se déclare insérée), les adresses extérieures ne sont
pas récupérées : leur adresse est imprimée. Le texte inséré arrive avec ses propres couleurs, sa
barre de navigation est retirée.

## Le site de ce dépôt

Les pages du site sont `/`, `/defis/casino`, `/defis/exemple`, `/histoire`, `/journal`. La greffe
occupe quelques lignes de `nuxt.config.ts` (bloc `terminal:`) et un `server/routes/pieces.post.ts`
pour l'action partagée. Le dossier `terminal/` ne contient aucun chemin, aucune couleur et aucune
classe du site.
