# Guide de contribution — Nuit de l'Info 2026

## Workflow Git (simple et sans prise de tête)

La branche `main` est **protégée** : tout push direct est bloqué. Chaque push sur `main` déploie automatiquement en production sur `https://nuitdelinfo.babycrash.fr`.

### 1. Créer sa branche
- Pour développer un défi normalement : `git checkout -b feat/mon-defi`
- Pour avoir une **URL de preview en ligne** avant de merger : `git checkout -b test_monnom`
  - Chaque push sur `test_<nom>` déploie automatiquement sur `https://test-<nom>-nuitdelinfo.babycrash.fr`.
  - Quand la PR est mergée et la branche supprimée, le Worker et le DNS sont nettoyés automatiquement.

### 2. Ajouter un défi sans conflit
1. Copiez `templates/defi-template.vue` → `app/pages/defis/<slug>.vue`.
2. Ajoutez l'entrée dans `app/utils/challenges.ts`.
3. Mettez `window`, `document`, `localStorage` et `<canvas>` dans `onMounted()` / `<ClientOnly>`.

### 3. Avant d'ouvrir une Pull Request
```bash
npm run typecheck
npm run build
```
Ouvrez votre PR vers `main`, attendez que le check CI `Build & Check (Nuxt 4)` soit vert, faites relire par un coéquipier, et mergez !
