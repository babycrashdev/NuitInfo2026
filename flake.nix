{
  description = "Nuit de l'Info 2026 — Nuxt 4 + Nitro sur Cloudflare Workers";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs = { self, nixpkgs, ... }:
    let
      devShell = system:
        let
          pkgs = import nixpkgs { inherit system; };

          # Fonctions du shell de dev. Dans un shell interactif, Nix les source
          # (via extraFile) ; hors shell interactif : source /chemin/nuitinfo-shell.sh
          helpers = pkgs.writeShellScript "nuitinfo-shell" ''
            # Le glibc qui sert déjà à node : c'est celui qu'on donne aux binaires npm.
            # Calcule a l'appel : le shellHook tourne avant que le PATH des paquets existe.
            glibc-nix() {
              patchelf --print-interpreter "$(command -v node)" 2>/dev/null | xargs dirname
            }

            # workerd est un binaire glibc lie sur /lib/ld-linux-x86-64.so.2, absent ici.
            # Sans cette recharge, npm run preview et wrangler dev meurent en
            # "cannot execute: required file not found".
            recharger-workerd() {
              local binaire=node_modules/@cloudflare/workerd-linux-64/bin/workerd
              local depot=/tmp/opencode/workerd-repare
              local glibc
              glibc=$(glibc-nix)
              if [ -L "$binaire" ]; then echo "workerd : recharge deja en place"; return 0; fi
              [ -f "$binaire" ] || { echo "workerd : absent (npm-install d'abord)"; return 0; }
              [ -x "$glibc/ld-linux-x86-64.so.2" ] || { echo "workerd : glibc introuvable"; return 1; }
              cp "$binaire" "$depot" && chmod +w "$depot" &&
                patchelf --set-interpreter "$glibc/ld-linux-x86-64.so.2" --set-rpath "$glibc" "$depot" &&
                rm -f "$binaire" && ln -s "$depot" "$binaire" &&
                echo "workerd recharge ($("$depot" --version 2>&1 | head -1))"
            }

            # Patch sur la CIBLE du symlink : sed -i sur un symlink le remplace par un
            # fichier regulier, et ses imports relatifs ne resolvent plus depuis .bin/.
            patch-shims() {
              [ -d node_modules/.bin ] || return 0
              local node
              node=$(command -v node)
              for shim in node_modules/.bin/*; do
                local cible
                cible=$(readlink -f "$shim")
                head -c 32 "$cible" 2>/dev/null | grep -q "^#!/usr/bin/env node" &&
                  sed -i "1s|^#!/usr/bin/env node|#!$node|" "$cible"
              done
              echo "shims npm patches ($(ls node_modules/.bin | wc -l) shims)"
            }

            # Le postinstall de npm relance `nuxt prepare` avec #!/usr/bin/env node :
            # /usr/bin/env n'existe pas ici, il echoue. Seule sequence qui marche :
            # installer sans scripts, patcher, rebuild (npm regenere les shims), repatcher.
            npm-install() {
              npm ci --ignore-scripts && patch-shims && npm rebuild --ignore-scripts &&
                patch-shims && recharger-workerd && npx nuxt prepare
            }

            echo "nuitinfo shell: npm-install · patch-shims · recharger-workerd · glibc-nix"
          '';
        in
        pkgs.mkShell {
          packages = [
            pkgs.nodejs_24 # même version que la CI (.github/workflows/ci.yml)
            pkgs.git
            pkgs.patchelf # recharge workerd avec le glibc de Nix
            pkgs.coreutils
            pkgs.findutils # xargs
          ];

          env.extraFile = helpers;

          # Source ici, pas seulement dans extraFile : extraFile n'est lu que par un shell
          # interactif. shellHook tourne aussi pour `nix develop -c cmd` et `--command cmd`.
          # Definir les fonctions ici est sur : rien n'est calcule, les calculs sont dans
          # les corps de fonction, evalues a l'appel, quand le PATH des paquets existe.
          shellHook = ''
            source ${helpers}
          '';
        };
    in
    {
      devShells = builtins.listToAttrs (map (s: { name = s; value.default = devShell s; }) [ "x86_64-linux" "aarch64-linux" ]);
    };
}
