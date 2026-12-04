#!/usr/bin/env bash
# Batterie de mesures du serveur local (port 3999, build NITRO_PRESET=node-server).
# bash terminal/tests/test-terminal.sh
S=${BASE:-http://127.0.0.1:3999}
W=$(mktemp -d)

mesure() { # fichier, entetes, etiquette
  node -e '
    const fs=require("fs")
    const t=fs.readFileSync(process.argv[1],"utf8")
    const nu=t.replace(/\x1b\[[0-9;]*m/g,"")
    const L=nu.split("\n")
    console.log(process.argv[3].padEnd(32),
      fs.readFileSync(process.argv[2],"utf8").split("\n")[0].padEnd(24),
      "lignes", String(L.length).padStart(4),
      "| largeur", String(Math.max(...L.map(l=>[...l].length))).padStart(3),
      "| SGR", String((t.match(/\x1b\[[0-9;]*m/g)||[]).length).padStart(3),
      "| balises", (nu.match(/<[a-zA-Z\/]/g)||[]).length)
  ' "$1" "$2" "$3"
}

for c in "/" "/defis/casino" "/defis/exemple" "/histoire" "/journal" "/nimportequoi" "/?color=never"; do
  t0=$(date +%s%N)
  curl -s -o "$W/out" -D "$W/head" "$S$c"
  t1=$(date +%s%N)
  mesure "$W/out" "$W/head" "$(( (t1-t0)/1000000 )) ms  ${c}"
done

echo "--- UA navigateur ---"
for c in "/" "/defis/casino"; do
  curl -s -o "$W/out" -D "$W/head" -A "Mozilla/5.0" -H "Accept: text/html" "$S$c"
  mesure "$W/out" "$W/head" "UA navigateur $c"
done

echo "--- assets et API non convertis ---"
A=$(curl -s -A "Mozilla/5.0" -H "Accept: text/html" "$S/" | grep -o "/_nuxt/[A-Za-z0-9_-]*\.js" | head -1)
for c in "$A" "/api/pieces"; do
  curl -s -o "$W/out" -D "$W/head" "$S$c"
  echo "  $c : $(grep -i '^content-type:' "$W/head" | head -1 | tr -d '\r')"
done

echo "--- cache /defis/casino (3 requetes) ---"
for i in 1 2 3; do
  t0=$(date +%s%N); curl -s -o /dev/null "$S/defis/casino"; t1=$(date +%s%N)
  echo "  requete $i : $(( (t1-t0)/1000000 )) ms"
done

echo "--- action POST /pieces (reponse texte) ---"
curl -s -X POST -d "titre=Le grenier de quartier&annee=2026&salle=communs&porteur=Asso Voisine&recit=Un local partage ou chacun depose ce dont il na plus besoin." "$S/pieces" | sed 's/\x1b\[[0-9;]*m//g' | head -3
rm -rf "$W"
