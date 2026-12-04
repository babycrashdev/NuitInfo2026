{
  description = "Nuit de l'Info 2026 — Nuxt 4 + Nitro sur Cloudflare Workers";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs = { self, nixpkgs, ... }:
    let
      devShell = system:
        let
          pkgs = import nixpkgs { inherit system; };

          # Les helpers sont des commandes dans le PATH, pas des fonctions shell.
          # Un shell function passe par le shellHook, que le plugin zsh-nix-shell execute
          # dans un sous-shell : le banner s'affiche et les fonctions sont perdues.
          # Une commande ne peut pas etre perdue par un sous-shell.
          # Le glibc qui sert deja a node : c'est celui qu'on donne aux binaires npm.
          glibc-nix = pkgs.writeShellScriptBin "glibc-nix" ''
            patchelf --print-interpreter "$(command -v node)" 2>/dev/null | xargs dirname
          '';

          # workerd est un binaire glibc lie sur /lib/ld-linux-x86-64.so.2, absent ici.
          # Sans cette recharge, npm run preview et wrangler dev meurent en
          # "cannot execute: required file not found".
          recharger-workerd = pkgs.writeShellScriptBin "recharger-workerd" ''
            binaire=node_modules/@cloudflare/workerd-linux-64/bin/workerd
            depot=/tmp/opencode/workerd-repare
            glibc=$(glibc-nix)
            if [ -L "$binaire" ]; then echo "workerd : recharge deja en place"; exit 0; fi
            [ -f "$binaire" ] || { echo "workerd : absent (npm-install d'abord)"; exit 0; }
            [ -x "$glibc/ld-linux-x86-64.so.2" ] || { echo "workerd : glibc introuvable"; exit 1; }
            cp "$binaire" "$depot" && chmod +w "$depot" &&
              patchelf --set-interpreter "$glibc/ld-linux-x86-64.so.2" --set-rpath "$glibc" "$depot" &&
              rm -f "$binaire" && ln -s "$depot" "$binaire" &&
              echo "workerd recharge ($("$depot" --version 2>&1 | head -1))"
          '';

          # Patch sur la CIBLE du symlink : sed -i sur un symlink le remplace par un
          # fichier regulier, et ses imports relatifs ne resolvent plus depuis .bin/.
          patch-shims = pkgs.writeShellScriptBin "patch-shims" ''
            [ -d node_modules/.bin ] || exit 0
            node=$(command -v node)
            for shim in node_modules/.bin/*; do
              cible=$(readlink -f "$shim")
              head -c 32 "$cible" 2>/dev/null | grep -q "^#!/usr/bin/env node" &&
                sed -i "1s|^#!/usr/bin/env node|#!$node|" "$cible"
            done
            echo "shims npm patches ($(ls node_modules/.bin | wc -l) shims)"
          '';

          # Le postinstall de npm relance `nuxt prepare` avec #!/usr/bin/env node :
          # /usr/bin/env n'existe pas ici, il echoue. Seule sequence qui marche :
          # installer sans scripts, patcher, rebuild (npm regenere les shims), repatcher.
          npm-install = pkgs.writeShellScriptBin "npm-install" ''
            npm ci --ignore-scripts && patch-shims && npm rebuild --ignore-scripts &&
              patch-shims && recharger-workerd && npx nuxt prepare
          '';
        in
        pkgs.mkShell {
          packages = [
            pkgs.nodejs_24 # même version que la CI (.github/workflows/ci.yml)
            pkgs.git
            pkgs.patchelf # recharge workerd avec le glibc de Nix
            pkgs.coreutils
            pkgs.findutils # xargs
            # chafa : le convertisseur d'images du terminal. npm run pixel
            # (outillage/pixeliser.mjs) l'appelle pour ecrire outillage/pixels/.
            # Le script n'installe rien, il suppose chafa dans le PATH (CHAFA=/chemin pour
            # l'indiquer ailleurs).
            pkgs.chafa
            glibc-nix
            recharger-workerd
            patch-shims
            npm-install
          ];

          shellHook = ''
            echo "nuitinfo shell: npm-install · patch-shims · recharger-workerd · glibc-nix (commandes)"
          '';
        };
    in
    {
      devShells = builtins.listToAttrs (map (s: { name = s; value.default = devShell s; }) [ "x86_64-linux" "aarch64-linux" ]);
    };
}
