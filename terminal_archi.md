# Architecture du terminal

Une seule façon de rendre : le terminal rend les pages du site. Écrire une page du site,
c'est écrire son écran terminal — rien n'est dupliqué, et les couleurs du terminal sont
littéralement celles du CSS.

```mermaid
flowchart TD
  A["curl -sL …/site"] --> B{"middleware 1-terminal.ts<br/>Accept + User-Agent"}
  B -->|"UA navigateur"| C["SSR du site → HTML"]
  B -->|"/api/*"| D["JSON pour le site"]
  B -->|"POST /pieces"| E[("état partagé<br/>KV MUSEE")]
  B -->|"curl"| F{"copie en cache<br/>depuis < 30 s ?"}
  F -->|oui| G["texte déjà prêt"]
  F -->|non| H["self-fetch du chemin<br/>UA navigateur, sans paramètre"] --> C
  C --> I["vers-terminal.ts<br/>html-to-text"]
  I --> J["feuille-css.ts<br/>CSS inliné lu : couleur, gras,<br/>majuscules, bordures"]
  J --> K["clip → 80 colonnes"] --> G
  G --> L["texte ANSI, 0 balise"]
  E -.-> C
```

## Qui fait quoi

| Fichier | Rôle |
| --- | --- |
| `server/middleware/1-terminal.ts` | négocie le client, self-fetch du chemin demandé, cache 30 s par page (Map bornée à 24), `/site` → `/defis/musee`, 404 converti |
| `server/utils/vers-terminal.ts` | `html-to-text` v10 : formateurs block/inline qui appliquent ce que la feuille CSS a donné, cadres en box-drawing, `form`/`input`/`button` retirés de la sortie |
| `server/utils/feuille-css.ts` | **lit le CSS inliné dans la réponse du SSR** (2 blocues, ~3,4 ko, 1,8 ms) : par classe et par balise, il retient `color`, `font-weight`, `text-transform`, `text-decoration`, `border`, `border-top`, `border-bottom`, en résolvant les `var()` |
| `shared/utils/palette.ts` | hex → code SGR 256. Aucune couleur n'est recopiée : elles viennent de la feuille CSS |
| `shared/utils/text.ts` | `WIDTH`, `stripAnsi`, `clip` — la garantie 80 colonnes |
| `server/utils/musee-ajout.ts` | `POST /pieces` : texte pour curl, JSON pour le site, une seule écriture |

## Trois règles à ne pas casser

- `npm run build` **ne vérifie pas les types** (vite/esbuild les ignore) : `npm run typecheck`
  avant chaque build, sinon un build vert peut cacher un serveur 500.
- Le self-fetch porte `user-agent: Mozilla/5.0` + `accept: text/html` et **aucun paramètre** :
  avec l'UA du client ou `?format=txt`, la requête interne serait servie en texte par la
  négociation et se rappellerait elle-même.
- Un 404 est une page : elle est convertie. Seuls les 5xx et les échecs de fetch deviennent
  « Le site n'a pas répondu. »

`bash outillage/test-terminal.sh` rejoue la batterie (codes, 80 colonnes, zéro balise,
`?color=never`, cache, action visible des deux côtés). `node outillage/palette.ts` échoue si le
lecteur CSS ne trouve plus les bordures et les couleurs du site réel.

## Coûts mesurés (serveur local, `NITRO_PRESET=node-server`)

Conversion seule : 11 ms pour 22,8 ko de HTML, lecture CSS comprise (1,8 ms pour 3,4 ko).
Self-fetch + conversion : ~40 ms de CPU, ~1 ms sur la copie en cache. Écran du musée :
160 lignes, 595 codes SGR, cadres box-drawing.
