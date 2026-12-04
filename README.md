# Nuit de l'Info 2026

Socle technique de l'équipe basé sur **Nuxt 4** + **Nitro** déployé sur **Cloudflare Workers** (`https://nuitdelinfo.babycrash.fr`).

## Démarrage rapide

```bash
npm install
npm run dev
```


L'application démarre sur `http://localhost:3000`.

## Ajouter un nouveau défi (zéro conflit Git)

1. Copiez `templates/defi-template.vue` vers `app/pages/defis/<mon-defi>.vue`.
2. Ajoutez votre défi dans `app/utils/challenges.ts` pour qu'il apparaisse sur la page d'accueil.
3. Si votre défi a besoin d'une route backend/API, créez un fichier dans `server/api/<mon-endpoint>.get.ts` (ou `.post.ts`).

### Règles anti-crash SSR à 3h du matin

Nuxt exécute le code Vue côté serveur avant de l'envoyer au navigateur :
- **Ne jamais** accéder à `window`, `document` ou `localStorage` directement dans `<script setup>`.
- Placez ce code dans `onMounted(() => { ... })` et entourez les composants 100 % navigateur (Canvas, jeux, etc.) avec `<ClientOnly>...</ClientOnly>`.

## Commandes utiles

- `npm run dev` : serveur de développement avec hot-reload
- `npm run build` : build de production (cible `cloudflare_module`)
- `npm run preview` : build + test local dans l'émulateur Cloudflare (`wrangler dev`)
- `npm run deploy` : build + déploiement manuel sur Cloudflare Workers

## CI/CD

- **Pull Request vers `main`** : vérifie la compilation TypeScript et le build Nuxt.
- **Push sur `main`** : déploie automatiquement sur `https://nuitdelinfo.babycrash.fr` via GitHub Actions.
