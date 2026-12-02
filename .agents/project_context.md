# Contexte Technique de Référence — `NuitInfo2026`

> **Dernière mise à jour** : `2026-12-02`

---

## 1. Identité & Git

| Propriété | Valeur vérifiée | Source |
|---|---|---|
| Dépôt GitHub | `https://github.com/babycrashdev/NuitInfo2026` (public) | `git remote -v` |
| Branche de production | `main` | `.github/workflows/ci.yml` |
| Branches de preview | `test_*` (ex: `test_damien` → `https://test-damien-nuitdelinfo.babycrash.fr`) | `.github/workflows/ci.yml` |
| Domaine de production | `https://nuitdelinfo.babycrash.fr` | `wrangler.jsonc` |

---

## 2. Stack technique vérifiée

| Composant | Version / Config | Source |
|---|---|---|
| Framework | Nuxt `^4.7.1` (structure `app/`), Vue `^3.5.46`, Vue Router `^5.5.3` | `package.json` |
| Typage | `typescript`, `vue-tsc` (`npm run typecheck`) | `package.json` |
| Serveur / Preset | Nitro (`cloudflare_module`, `deployConfig: true`, `nodeCompat: true`) | `nuxt.config.ts` |
| Déploiement | Cloudflare Workers via `wrangler ^4.0.0` (`compatibility_date: 2026-12-02`) | `wrangler.jsonc`, `package.json` |
| Override npm | `rollup: "4.69.2"` (contournement 404 npm sur `rollup@4.69.3`) | `package.json` |
| Zone Cloudflare | `babycrash.fr` (Compte `9bbb46e3859fbf5300d9503f667e78bb`) | Secrets GitHub |

---

## 3. Arborescence clé

```text
NuitInfo2026/
├── .agents/                  # Documentation vivante & règles pour devs et agents IA
├── .github/workflows/
│   ├── ci.yml                # Build/check sur PR, deploy prod sur main, deploy preview sur test_*
│   └── cleanup-preview.yml   # Suppression auto du Worker + DNS quand une branche test_* est supprimée
├── app/
│   ├── app.vue               # Racine NuxtLayout + NuxtPage
│   ├── layouts/default.vue   # Layout principal (barre de nav + footer + variables CSS)
│   ├── pages/
│   │   ├── index.vue         # Page d'accueil (futur sujet national)
│   │   └── defis/exemple.vue # Défi exemple de référence
│   └── utils/challenges.ts   # Registre central des défis affichés sur l'accueil
├── server/
│   └── api/health.get.ts     # Endpoint test GET /api/health
├── templates/
│   └── defi-template.vue     # Template prêt à copier pour créer un nouveau défi
├── nuxt.config.ts            # Config Nuxt + Nitro cloudflare_module
├── wrangler.jsonc            # Config Cloudflare Workers (prod: nuit-info-2026)
└── package.json              # Scripts + dépendances
```

---

## 4. Commandes exactes

| Action | Commande | Notes |
|---|---|---|
| Installer les dépendances | `npm install` (ou `npm ci` en CI) | Lance `nuxt prepare` via `postinstall` |
| Serveur de dev local | `npm run dev` | `http://localhost:3000` |
| Build production | `npm run build` | Génère `.output/` + `.wrangler/deploy/config.json` |
| Vérification types | `npm run typecheck` | `nuxt typecheck` (`vue-tsc`) |
| Preview locale Workers | `npm run preview` | `npm run build && wrangler dev` |
| Déploiement manuel | `npm run deploy` | `npm run build && wrangler deploy` |
| Types Cloudflare bindings | `npm run cf-typegen` | `wrangler types` |

---

## 5. CI/CD & Secrets GitHub

Secrets configurés sur `babycrashdev/NuitInfo2026` :
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN` (permissions : Workers Scripts Edit, Workers Routes Edit, DNS Edit, KV/R2/Observability Edit)

Comportement automatique :
- **PR vers `main`** : build de vérification uniquement.
- **Push sur `main`** : build + déploiement sur Worker `nuit-info-2026` → `https://nuitdelinfo.babycrash.fr`.
- **Push sur `test_*`** : build + déploiement sur Worker `nuit-info-2026-<slug>` → `https://<slug>-nuitdelinfo.babycrash.fr`.
- **Suppression d'une branche `test_*`** : suppression automatique du Worker `nuit-info-2026-<slug>` et de son enregistrement DNS via `cleanup-preview.yml`.
