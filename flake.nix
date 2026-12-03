{
  description = "Nuit de l'Info 2026 — Nuxt 4 + Nitro sur Cloudflare Workers";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs = { nixpkgs, ... }:
    let
      devShell = system:
        let pkgs = import nixpkgs { inherit system; };
        in pkgs.mkShell {
          packages = [
            pkgs.nodejs_24 # même version que la CI (.github/workflows/ci.yml)
            pkgs.git
          ];

          shellHook = ''
            # Sous Nix, /usr/bin/env n'existe pas : les shims npm installés
            # (#!/usr/bin/env node) échouent. On les réécrit vers node absolu.
            if [ -d node_modules/.bin ]; then
              for shim in node_modules/.bin/*; do
                head -c 32 "$shim" 2>/dev/null | grep -q '^#!/usr/bin/env node' &&
                  sed -i "1s|.*|#!$(command -v node)|" "$shim"
              done
            fi

            echo "node $(node -v) / npm $(npm -v) — npm run dev → http://localhost:3000"
            echo "npm run typecheck · npm run build · npm run preview · npm run deploy"
          '';
        };
    in
    {
      devShells = builtins.listToAttrs (map (s: { name = s; value.default = devShell s; }) [ "x86_64-linux" "aarch64-linux" ]);
    };
}
