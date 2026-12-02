# Base de connaissances partagée — `.agents/`

Ce répertoire constitue la **source de vérité centrale, structurée et vivante** du projet **`NuitInfo2026`** pour tout membre de l'équipe et tout agent IA intervenant sur le dépôt (préparation et Nuit de l'Info 2026).

---

## Protocole obligatoire pour tout agent et développeur

### Règle 1 — Lecture prioritaire avant toute action
Avant toute exploration du code, modification ou déploiement, consulter dans l'ordre :
1. `.agents/README.md` (ce protocole et les règles anti-crash)
2. `.agents/project_context.md` (stack réelle, architecture, commandes, URLs, CI/CD)
3. `.agents/defis_tracker.md` (sujet national, défis choisis, responsables, branches, previews)
4. `.agents/agent_notes.md` (pièges techniques, décisions d'architecture, contournements)

### Règle 2 — Règles d'or anti-crash (jour J / 3h du matin)
1. **Zéro accès DOM/Browser au top-level** : Nuxt exécute `<script setup>` côté serveur (SSR Cloudflare Workers). Tout accès à `window`, `document`, `localStorage`, `navigator` ou `<canvas>` doit être placé dans `onMounted(() => { ... })` et les composants 100 % navigateur entourés de `<ClientOnly>...</ClientOnly>`.
2. **Isolation par défi** : chaque défi doit vivre dans sa propre page `app/pages/defis/<slug>.vue` (copiée depuis `templates/defi-template.vue`) et être référencé dans `app/utils/challenges.ts`. Éviter de modifier `app/layouts/default.vue` sans coordination.
3. **Endpoints serveur Nitro** : toute logique serveur (API, proxy, détection `User-Agent` / `Accept` pour `curl`, KV/D1) va dans `server/api/` ou `server/middleware/`. Lire les bindings Cloudflare via `event.context.cloudflare.env` et les variables via `useRuntimeConfig(event)` dans le handler (jamais au top-level du module).
4. **Ne jamais casser `main`** : développer sur une branche (`feat/...` ou `test_<nom>`). Utiliser une branche `test_<nom>` pour obtenir une URL de preview dédiée avant de merger sur `main`.

### Règle 3 — Mise à jour continue
À l'issue de toute tâche significative (ajout d'un défi, ajout d'un module Nuxt ou binding KV/D1, changement CI/CD, découverte d'un bug/contournement) :
- Mettre à jour `.agents/defis_tracker.md` (statut, responsable, branche, URL).
- Mettre à jour `.agents/project_context.md` si la stack, les bindings ou les commandes changent.
- Consigner tout piège ou décision technique dans `.agents/agent_notes.md` avec date, contexte et preuve (`fichier:ligne` ou sortie de commande).

---

## Inventaire des fichiers `.agents/`

| Fichier | Rôle |
|---|---|
| [README.md](https://github.com/babycrashdev/NuitInfo2026/blob/main/.agents/README.md) | Protocole obligatoire, règles anti-crash Nuxt/Workers et conventions d'équipe. |
| [project_context.md](https://github.com/babycrashdev/NuitInfo2026/blob/main/.agents/project_context.md) | Fiche technique vérifiée : stack, arborescence, commandes, CI/CD, URLs prod/preview. |
| [defis_tracker.md](https://github.com/babycrashdev/NuitInfo2026/blob/main/.agents/defis_tracker.md) | Tableau de suivi du sujet national et des défis (responsable, branche, statut). |
| [agent_notes.md](https://github.com/babycrashdev/NuitInfo2026/blob/main/.agents/agent_notes.md) | Journal chronologique des pièges techniques et décisions d'architecture. |
