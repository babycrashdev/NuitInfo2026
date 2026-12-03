#!/usr/bin/env bash
# Batterie de mesures du serveur local (PORT 3999, build NITRO_PRESET=node-server).
# node outillage/test-terminal.ts  (ou: bash outillage/test-terminal.sh)
S=http://127.0.0.1:3999
W=$(mktemp -d)

mesure() { # fichier, entetes, etiquette
  node -e '
    const fs=require("fs")
    const t=fs.readFileSync(process.argv[1],"utf8")
    const nu=t.replace(/\x1b\[[0-9;]*m/g,"")
    const L=nu.split("\n")
    const type=fs.readFileSync(process.argv[2],"utf8").split("\n")[0]
    console.log(process.argv[3].padEnd(30), type.padEnd(40), "lignes", String(L.length).padStart(4),
      "| largeur", String(Math.max(...L.map(l=>[...l].length))).padStart(3),
      "| SGR", String((t.match(/\x1b\[[0-9;]*m/g)||[]).length).padStart(3),
      "| balises", (nu.match(/<[a-zA-Z\/]/g)||[]).length)
  ' "$1" "$2" "$3"
}

for c in "" "/aide" "/salles" "/salles/climat" "/pieces" "/pieces/9" "/visite" "/site" "/site?color=never" "/nimportequoi"; do
  t0=$(date +%s%N)
  curl -s -o "$W/out" -D "$W/head" "$S$c"
  t1=$(date +%s%N)
  mesure "$W/out" "$W/head" "$(( (t1-t0)/1000000 )) ms  ${c:-(racine)}"
done

echo "--- UA navigateur ---"
for c in "/" "/defis/musee" "/site"; do
  curl -s -o "$W/out" -D "$W/head" -A "Mozilla/5.0" -H "Accept: text/html" "$S$c"
  mesure "$W/out" "$W/head" "UA navigateur $c"
done

echo "--- cache /site (3 requetes) ---"
for i in 1 2 3; do
  t0=$(date +%s%N); curl -s -o /dev/null "$S/site"; t1=$(date +%s%N)
  echo "  requete $i : $(( (t1-t0)/1000000 )) ms"
done

echo "--- piece visiteuse dans /site (cache rechargee) ---"
curl -s -X POST -d "titre=Le grenier de quartier&annee=2026&salle=communs&porteur=Asso Voisine&recit=Un local partage ou chacun depose ce dont il na plus besoin." "$S/pieces" >/dev/null
sleep 31
curl -s "$S/site" | sed 's/\x1b\[[0-9;]*m//g' | grep -c "grenier de quartier"
echo "--- /visite.anim (flux 3D, 48 images) ---"
t0=$(date +%s%N)
curl -s -o "$W/anim" "$S/visite.anim"
t1=$(date +%s%N)
echo "  octets: $(wc -c < "$W/anim") | chunks: $(grep -c $'\x1b\[H' "$W/anim") | $(( (t1-t0)/1000000 )) ms"
echo "--- piece visiteuse dans la liste texte /pieces ---"
curl -s "$S/pieces" | sed 's/\x1b\[[0-9;]*m//g' | grep -c "grenier de quartier"
rm -rf "$W"
