## Défi / Sujet concerné
<!-- Ex: Sujet national, Casse-briques, Défi terminal curl... -->


## Résumé rapide
<!-- Qu'est-ce qui a été ajouté ou corrigé ? -->


## Preview (si branche `test_*`)
<!-- Ex: https://test-damien-nuitdelinfo.babycrash.fr/defis/mon-defi -->


## Checklist anti-crash (3h du matin)
- [ ] `npm run typecheck` et `npm run build` passent
- [ ] Aucun accès à `window`, `document` ou `localStorage` hors `onMounted()` / `<ClientOnly>`
- [ ] Si nouveau défi : ajouté dans `app/utils/challenges.ts` et `.agents/defis_tracker.md`
