L'id est le petit identifiant de 32 caractères hexadécimaux du namespace, pas son nom. Deux façons de le lire :
1. Tableau de bord (le plus rapide)
https://dash.cloudflare.com → choisis ton compte → Storage & Databases (Stockage → Key/Value) → KV → la ligne du namespace : la colonne ID (32 caractères). Direct : https://dash.cloudflare.com/<id-du-compte>/services/kv.
2. En ligne de commande, dans le dépôt (sur ta machine)
cd ~/Projets/NuitInfo2026
npx wrangler whoami              # vérifie que tu es connecté, donne l'id du compte
npx wrangler kv namespace list   # liste : "MUSEE"  Unique ID: 1a2b3c…
Pas de namespace encore ? Crée-le, wrangler imprime l'id :
npx wrangler kv namespace create MUSEE
Le binding doit rester MUSEE : c'est le nom que le code lit (event.context.cloudflare.env.MUSEE dans server/utils/musee-kv.ts). Le nom affiché dans le dashboard, lui, est libre.
Puis une ligne à remplir dans wrangler.jsonc (ligne 11) :
{ "binding": "MUSEE", "id": "1a2b3c…tes 32 caractères…" }
L'id n'est pas un secret (c'est l'adresse du namespace, pas une clé) : tu peux le committer tel quel, le CI en a besoin pour déployer.
Bonus pour les secrets GitHub : après npx wrangler login, wrangler garde le token OAuth dans ~/.config/wrangler/config.json (clé oauth_token) — c'est exactement ce qui sert de CLOUDFLARE_API_TOKEN dans Settings → Secrets and variables → Actions de ton dépôt GitHub.
