# Journal des Notes Techniques — `.agents/agent_notes.md`

---

### [2026-12-02] — Override `rollup@4.69.2` dans `package.json`
- **Date** : 2026-12-02
- **Agent / Tâche** : Setup initial Nuxt 4
- **Constat** : `npm install` échouait avec `404 Not Found - GET https://registry.npmjs.org/rollup/-/rollup-4.69.3.tgz`.
- **Impact** : Blocage de l'installation locale et CI tant que `4.69.3` n'est pas disponible sur le registre npm.
- **Références / Action recommandée** : `"overrides": { "rollup": "4.69.2" }` ajouté dans `package.json`. Peut être retiré ultérieurement si besoin, mais assure un `npm ci` déterministe en CI.

### [2026-12-02] — Contrainte SSL & DNS pour les previews `test_*` sur Cloudflare
- **Date** : 2026-12-02
- **Agent / Tâche** : Architecture des environnements de preview par branche
- **Constat** : Le certificat SSL universel gratuit de Cloudflare couvre `*.babycrash.fr` (1ᵉʳ niveau), mais pas `*.*.babycrash.fr` (2ᵉ niveau comme `test-damien.nuitdelinfo.babycrash.fr`). De plus, `_` est interdit dans les noms d'hôtes DNS.
- **Impact** : Les branches `test_<nom>` sont sanitisées (`_` → `-`, minuscules) et déployées sur `<slug>-nuitdelinfo.babycrash.fr` (1 seul niveau sous `babycrash.fr`), avec suppression auto du Worker à la suppression de la branche.
- **Références / Action recommandée** : Voir `.github/workflows/ci.yml` et `.github/workflows/cleanup-preview.yml`.

### [2026-12-02] — Test `curl.exe` sur Cloudflare Workers (`nuitdelinfo.babycrash.fr`)
- **Date** : 2026-12-02
- **Agent / Tâche** : Vérification post-déploiement initial
- **Constat** : `curl.exe -sL https://nuitdelinfo.babycrash.fr/api/health` et `curl.exe -sI https://nuitdelinfo.babycrash.fr/` ont répondu `200 OK` sans blocage WAF/Bot Fight Mode.
- **Impact** : Si l'équipe choisit un défi CLI (`curl`), les requêtes HTTP en ligne de commande passent la couche Cloudflare par défaut.

### [2026-12-02] — Protection de `main`, templates GitHub et `typecheck`
- **Date** : 2026-12-02
- **Agent / Tâche** : Configuration Git/GitHub & filet de sécurité CI
- **Constat** : Ajout de `typescript` + `vue-tsc` (`npm run typecheck` validé en local avec code `0`), templates `.github/` (`PULL_REQUEST_TEMPLATE.md`, `ISSUE_TEMPLATE/{defi,bug}.yml`, `CODEOWNERS`), `CONTRIBUTING.md`, `delete_branch_on_merge: true`, et protection de `main` (PR + `1` review + check `Build & Check (Nuxt 4)`, `enforce_admins: false`).
- **Impact** : Les agents IA et devs sont protégés contre les erreurs de typage et les pushs accidentels sur `main`, tout en gardant un déblocage admin possible la nuit.

### [2026-12-03] — Routage `/defis/*` cassé par `pages/defis.vue` + défi Data Detective
- **Date** : 2026-12-03
- **Agent / Tâche** : Défi « Data Detective » (BGH)
- **Constat** : `app/pages/defis.vue` coexistant avec `app/pages/defis/` en faisait une route parente sans `<NuxtPage />` : toute URL `/defis/<slug>` (y compris `/defis/exemple`) affichait le musée. Correctif : `git mv app/pages/defis.vue app/pages/defis/index.vue`. Autre correctif : `min-width: 0` sur `.main-wrapper` (`app/layouts/default.vue`), sinon un tableau large poussait toute la page hors écran (flex item `min-width: auto`).
- **Impact** : Ne jamais recréer `app/pages/defis.vue`. Data Detective : logique pure dans `app/utils/serenite-audit.ts` (anomalies détectées, pas codées en dur), journal des décisions en `localStorage` (clé `bgh-audit:salle-02:v1`) lu aussi par le musée (`app/pages/defis/index.vue`) pour tamponner le chiffre de la SALLE-02. Rejeu direct : `/defis/data-detective?cas=tous` (ou `manquant|doublon|incoherent`). Pas de binding KV : journal par navigateur, export JSON disponible.
