<script setup lang="ts">
// Planche d'essai du terminal : chaque section declare un morceau de CSS, et sa legende dit
// ce que le terminal doit en faire. Utile en developpement, pas pour le jury.
const SALLES = ['energie', 'climat', 'santé', 'communs', 'hasard']

const TABLEAU = [
  { salle: 'Énergie', piece: 'Stockage gravitationnel', annee: 2012, etat: 'exploitée' },
  { salle: 'Climat', piece: 'Retour des zones humides', annee: 2019, etat: 'suivie' },
  { salle: 'Santé', piece: 'Diagnostic hors hôpital', annee: 2024, etat: 'en cours' },
  { salle: 'Communs', piece: 'Bibliothèque de quartier', annee: 2007, etat: 'exploitée' },
]
</script>

<template>
  <div class="planche">
    <header class="hero">
      <span class="tag">Planche d'essai</span>
      <h1>Lecture du CSS par le terminal</h1>
      <p class="lead">
        Chaque cadre teste une propriété. La <span class="legende">legende grisée</span> annonce le
        CSS déclaré, le rendu terminal doit suivre. <strong>Rien ici n'est écrit pour le jury.</strong>
      </p>
    </header>

    <section class="panel">
      <h2>1 · Couleurs</h2>
      <p class="legende">color: var(--accent) · var(--ok) · var(--muted) · #e05555 · rgb(120,200,60)</p>
      <p class="ligne">
        <span class="acCcent">accent par var()</span>
        <span class="ok">ok par var()</span>
        <span class="gris">muted par var()</span>
        <span class="rouge">hex brut</span>
        <span class="vert">rgb() brut</span>
      </p>
      <p class="legende">background: var(--accent-soft) — sans effet attendu au terminal</p>
      <p class="ligne">
        <span class="fond">texte sur fond coloré</span>
      </p>
    </section>

    <section class="panel">
      <h2>2 · Poids, casse, décorations</h2>
      <p class="legende">font-weight: 300 · 500 · 700 · 900 (seuil 600 = gras)</p>
      <p class="ligne">
        <span class="poids3">graisse 300</span>
        <span class="poids5">graisse 500</span>
        <span class="poids7">graisse 700</span>
        <span class="poids9">graisse 900</span>
      </p>
      <p class="legende">text-transform: uppercase · capitalize · lowercase · text-decoration: underline · line-through · italic</p>
      <p class="ligne">
        <span class="maj">mots en majuscules</span>
        <span class="init">mots initialisés</span>
        <span class="min">MOTS EN MINUSCULES</span>
        <span class="sou">souligné</span>
        <span class="barre">barré</span>
        <span class="ital">italique</span>
      </p>
    </section>

    <section class="panel bord">
      <h2>3 · Bordures</h2>
      <p class="legende">border: 1px solid var(--border) → cadre ; border: 2px dashed → cadre ; border: 1px dotted → cadre ; border: 3px double → cadre ; aucun → pas de cadre</p>
      <p class="sd solid">bordure solide</p>
      <p class="tirets">bordure tirets</p>
      <p class="points">bordure points</p>
      <p class="double">bordure double</p>
      <p class="aucune">aucune bordure</p>
      <p class="legende">border-top · border-bottom → filet pleine largeur</p>
      <p class="filet">filets haut et bas</p>
      <p class="legende">linear-gradient en bordure → pas de cadre attendu</p>
      <p class="degrade">bordure en dégradé</p>
    </section>

    <section class="panel">
      <h2>4 · Cadres et listes</h2>
      <p class="legende">la 1re ligne du bloc devient le titre du cadre (ici <code>h2</code>)</p>
      <ul>
        <li v-for="salle in SALLES" :key="salle">{{ salle }}</li>
      </ul>
      <ol>
        <li>étape énergie</li>
        <li>étape climat</li>
      </ol>
      <dl class="liste">
        <dt>Cadre</dt><dd>box-drawing, 80 colonnes</dd>
        <dt>Filet</dt><dd>border-top ou border-bottom</dd>
      </dl>
      <blockquote class="citation">
        Un visiteur sans navigateur lit la même page, en texte, en couleurs.
      </blockquote>
      <hr>
      <p class="legende">pré-formaté : indentation conservée, gras du CSS appliqué</p>
      <pre class="code">salle: energie
  piece: 2012
  etat: exploitée</pre>
    </section>

    <section class="panel">
      <h2>5 · Tableau</h2>
      <p class="legende">table/thead/th/td/tfoot : formatateur intégré de html-to-text</p>
      <table class="tableau">
        <caption>Quatre salles, quatre pièces</caption>
        <thead>
          <tr><th>Salle</th><th>Pièce</th><th>Année</th><th>État</th></tr>
        </thead>
        <tbody>
          <tr v-for="ligne in TABLEAU" :key="ligne.piece">
            <td>{{ ligne.salle }}</td>
            <td>{{ ligne.piece }}</td>
            <td class="annee">{{ ligne.annee }}</td>
            <td>{{ ligne.etat }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr><td colspan="4">Pied du tableau</td></tr>
        </tfoot>
      </table>
    </section>

    <section class="panel">
      <h2>6 · Liens et média</h2>
      <p class="legende">lien simple → texte + chemin ; lien encadré (.carte) → cadre ; image → texte alternatif</p>
      <p class="ligne">
        <NuxtLink to="/defis/musee">Musée des réussites humaines</NuxtLink>
        <a href="https://nuitdelinfo.babycrash.fr">Racine du site</a>
        <a href="https://example.org/page">Page externe</a>
      </p>
      <a href="/defis/musee" class="carte">
        <span class="tag">Carte</span>
        <span class="carte-titre">Lien encadré</span>
        <span class="legende">border sur un &lt;a&gt; : le terminal doit encadrer</span>
      </a>
      <figure class="figure">
        <img src="/favicon.ico" alt="Icône du site" width="32" height="32">
        <figcaption>Image avec texte alternatif</figcaption>
      </figure>
    </section>

    <section class="panel">
      <h2>7 · Ce que le terminal ne lit pas</h2>
      <p class="legende">
        style inline, sélecteurs composés, états <code>:hover</code>, <code>@media</code>,
        <code>border-radius</code>, <code>grid</code>, <code>letter-spacing</code> : déclarés ici,
        sans effet attendu au terminal.
      </p>
      <p class="ligne">
        <span style="color: #ff0000; font-weight: 900">style inline rouge 900</span>
        <span class="compose">sélecteur composé .legende.compose</span>
        <span class="survol">état survol</span>
      </p>
      <p class="legende compose">légal en CSS, ignoré au terminal</p>
      <p class="espacement">lettrage élargi, rayons et grille sans effet</p>
      <form class="ligne">
        <label for="champ">Champ</label>
        <input id="champ" type="text" placeholder="le formulaire disparaît du terminal">
        <button type="submit">Bouton</button>
      </form>
    </section>

    <footer class="pied">
      <span class="legende">Planche d'essai — <code>/defis/lecture-css</code>, hors parcours du jury</span>
    </footer>
  </div>
</template>

<style scoped>
.planche { display: grid; gap: 1.5rem; }

.legende {
  color: var(--muted);
  font-size: 0.85rem;
  margin: 0 0 0.6rem;
}

.ligne { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; margin: 0 0 1rem; }

.acCcent { color: var(--accent); }
.ok { color: var(--ok); }
.gris { color: var(--muted); }
.rouge { color: #e05555; }
.vert { color: rgb(120, 200, 60); }
.fond { color: var(--bg); background: var(--accent-soft); padding: 0.3rem 0.6rem; border-radius: 8px; }

.poids3 { font-weight: 300; }
.poids5 { font-weight: 500; }
.poids7 { font-weight: 700; }
.poids9 { font-weight: 900; }
.maj { text-transform: uppercase; }
.init { text-transform: capitalize; }
.min { text-transform: lowercase; }
.sou { text-decoration: underline; }
.barre { text-decoration: line-through; }
.ital { font-style: italic; }

.bord { padding: 1rem; }
.solid { border: 1px solid var(--border); padding: 0.6rem; }
.tirets { border: 2px dashed var(--accent); padding: 0.6rem; }
.points { border: 1px dotted var(--muted); padding: 0.6rem; }
.double { border: 3px double var(--ok); padding: 0.6rem; }
.aucune { border: 0; padding: 0.6rem; }
.filet { border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); padding: 0.6rem 0; }
.degrade { border: 2px solid transparent; border-image: linear-gradient(90deg, var(--accent), var(--ok)) 1; padding: 0.6rem; }

.citation {
  border-left: 3px solid var(--accent);
  color: var(--muted);
  margin: 0 0 1rem;
  padding-left: 1rem;
}

.code {
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--accent);
  font-weight: 700;
  padding: 0.8rem;
  overflow: auto;
}

.tableau { border: 1px solid var(--border); border-collapse: collapse; width: 100%; }
.tableau th, .tableau td { border: 1px solid var(--border); padding: 0.4rem 0.6rem; text-align: left; }
.tableau th { background: var(--surface); text-transform: uppercase; font-weight: 700; }
.tableau caption { color: var(--muted); padding-bottom: 0.4rem; }

.carte {
  display: grid;
  gap: 0.4rem;
  border: 1px solid var(--accent);
  border-radius: 14px;
  padding: 1rem;
  margin-bottom: 1rem;
}
.carte-titre { font-weight: 700; color: var(--accent); }
.tag {
  color: var(--accent);
  background: var(--accent-soft);
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
}

.figure { margin: 0; }
.figure img { border: 1px solid var(--border); }

.compose { color: var(--ok); }
.survol:hover { color: #ffffff; font-weight: 900; }
.espacement { letter-spacing: 0.3em; border-radius: 20px; }

.pied { border-top: 1px solid var(--border); padding-top: 1rem; }

@media (max-width: 600px) {
  .ligne { display: block; }
  .tableau { font-size: 0.8rem; }
}
</style>
