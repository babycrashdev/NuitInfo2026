<script setup lang="ts">
const { data: health, pending } = await useFetch('/api/health')

const articles = [
  {
    slug: 'casino-ultra-riches',
    link: '/defis/casino',
    iframeSrc: '/defis/casino',
    rubrique: 'FINANCE & DÉMESURE · CARNET #01',
    title: 'Le « Grand Casino Élysée-Orbite » : la roulette des milliardaires',
    subtitle: 'Fondé par les grandes fortunes actuelles, ce cercle fermé mise désormais les ressources mondiales sur un coup de dés.',
    imageTag: 'APERÇU EN DIRECT · TERMINAL DU CASINO',
    imageCaption: 'FIG. 1 — Interface interactive du casino réservé aux 0,001 % les plus riches.',
    body: 'Las Vegas et Monaco ne suffisaient plus à tromper leur ennui. D’après les feuillets saisis sur le sujet, les milliardaires de notre époque auraient bâti un sanctuaire du jeu réservé aux 0,001 % les plus riches. À l’intérieur, on ne mise plus de simples millions, mais des concessions d’eau potable, des brevets médicaux ou des fuseaux horaires entiers. Le témoin affirme que 94 % de l’économie mondiale y change de main chaque vendredi soir.'
  },
  {
    slug: 'neuropass-serenite',
    rubrique: 'SANTÉ & TRAVAIL · CARNET #02',
    title: 'Implant « Sérénité+ » : la tristesse et l’esprit critique éradiqués',
    subtitle: 'Un micro-courant cortical remplace vos doutes par une gratitude infinie envers votre employeur.',
    imageTag: 'SCHÉMA #02',
    imageCaption: 'FIG. 2 — Dessin d’un circuit micro-crânien baptisé « Module de Gratitude Salariale ».',
    body: 'Pourquoi souffrir d’anxiété climatique quand une simple impulsion électrique suffit à produire une euphorie docile ? Dans le futur qu’il décrit, chaque salarié souscrit automatiquement à Sérénité+ (149 €/mois prélevés à la source). Résultat : 100 % des citoyens se déclarent « extrêmement heureux » et aucune grève n’aurait eu lieu depuis quatre ans.'
  },
  {
    slug: 'ecopur-biocycle',
    rubrique: 'ÉCOLOGIE & RETRAITES · CARNET #03',
    title: 'Programme « Biocycle Citoyen » : utiles jusqu’au dernier gramme',
    subtitle: 'À 68 ans ou sous 400 points de score social, chaque habitant est joyeusement reconverti en engrais.',
    imageTag: 'PLAN #03',
    imageCaption: 'FIG. 3 — Diagramme d’une usine de compostage urbain alimentant des vergers municipaux.',
    body: 'Comment résoudre d’un seul coup le déficit des retraites et l’appauvrissement des sols ? L’homme a éclaté d’un rire nerveux avant de nous tendre ce prospectus : dès 68 ans — ou sous la barre des 400 points civiques — chaque citoyen intègre le cycle de valorisation organique haute performance pour nourrir les vergers urbains.'
  },
  {
    slug: 'atmos-premium-air',
    rubrique: 'RESSOURCES · CARNET #04',
    title: 'Oxygène « Atmos-Gold » : respirez l’air authentique du XXe siècle',
    subtitle: 'Pour les non-abonnés, la respiration en extérieur reste gracieusement tolérée 15 minutes par jour.',
    imageTag: 'BREVET #04',
    imageCaption: 'FIG. 4 — Croquis d’une bonbonne portative munie d’un compteur horaire et d’un lecteur de carte.',
    body: 'Selon son récit, la troposphère aurait été brevetée en 2045. Sous des dômes filtrants, les abonnés Premium profitent d’un air enrichi à 21 % d’oxygène pur sans microplastiques. Les autres citoyens disposent d’un forfait gratuit de quinze minutes quotidiennes à l’air libre avant facturation à la bouffée.'
  },
  {
    slug: 'chrono-travail-infini',
    rubrique: 'PRODUCTIVITÉ · CARNET #05',
    title: 'Protocole « No-Rest » : le sommeil définitivement aboli',
    subtitle: 'Grâce à l’eau courante nano-caféinée, l’humanité travaille 22 heures sur 24 dans la bonne humeur.',
    imageTag: 'RAPPORT #05',
    imageCaption: 'FIG. 5 — Horloge à 24 heures annotée par le sujet : 22 h de production, 2 h de maintenance.',
    body: '« Dormir huit heures par nuit était une superstition archaïque », nous a-t-il lancé, les yeux injectés de sang. Dans sa vision de 2046, une nano-synthèse caféinée injectée dans l’eau potable municipale supprime tout besoin de repos, propulsant le PIB mondial de +310 %.'
  }
]

const openArticle = (link?: string) => {
  if (link) {
    navigateTo(link)
  }
}
</script>

<template>
  <div class="newspaper-page">
    <main class="sheet">
      <!-- EN-TÊTE DU JOURNAL -->
      <header class="masthead">
        <div class="meta-bar">
          <span>ÉDITION SPÉCIALE · N° 4092</span>
          <span>PRIX : 2,50 €</span>
          <span class="status">
            <span class="dot" :class="{ ok: health?.status === 'ok' }"></span>
            {{ pending ? 'Téléscripteur...' : health?.status === 'ok' ? 'Rédaction en ligne' : 'Archives locales' }}
          </span>
        </div>

        <h1 class="paper-title">LE CHRONIQUEUR</h1>
        <p class="paper-subtitle">QUOTIDIEN D'INFORMATION & DE CURIOSITÉS SCIENTIFIQUES</p>
      </header>

      <!-- LA UNE : L'HOMME DU FUTUR -->
      <section class="front-story">
        <div class="kicker">FAIT DIVERS OU PROPHÉTIE ?</div>
        <h2 class="headline">Un homme reviens du future !!!</h2>

        <p class="deck">
          Retrouvé hagard hier à l'aube avec une mallette de plans impossibles, un inconnu affirme débarquer de 2046. Génie visionnaire ou mythomane en plein délire ? Enquête sur ses troublantes révélations.
        </p>

        <!-- Placeholder Photo de Une -->
        <figure class="photo-box">
          <div class="photo-placeholder">
            <span class="photo-stamp">PHOTO D'ARCHIVE · COMMISSARIAT</span>
            <p>
              [ Emplacement photo : portrait de l'inconnu en combinaison argentée déchirée, serrant ses carnets contre lui ]
            </p>
          </div>
          <figcaption>
            L'individu refuse de donner son nom mais soutient que nos dirigeants lui « doivent déjà des droits d'auteur ».
          </figcaption>
        </figure>

        <div class="intro-columns">
          <p>
            <strong>I</strong>l était 4 h 12 du matin lorsqu'une patrouille l'a découvert assis sur les marches de l'Hôtel de Ville, grelottant et murmurant des taux de rendement atmosphérique. À ses pieds : une valise remplie de schémas techniques d'une précision déconcertante.
          </p>
          <p>
            <strong>Voyageur temporel authentique ou esprit totalement brisé ?</strong> Impossible de trancher. Ses discours oscillent entre la froideur d'un technocrate et l'exaltation d'un fou furieux. Voici ce que contiennent les cinq carnets retrouvés sur lui.
          </p>
        </div>
      </section>

      <div class="section-divider">
        <span>LES INVENTIONS DE SES CARNETS</span>
      </div>

      <!-- LISTE DES ARTICLES EN SCROLLANT -->
      <section class="articles-list">
        <article
          v-for="art in articles"
          :key="art.slug"
          class="news-article"
          :class="{ 'is-clickable': Boolean(art.link) }"
          @click="openArticle(art.link)"
        >
          <div class="article-rubrique">
            <span>{{ art.rubrique }}</span>
            <span v-if="art.link" class="read-more-tag">OUVRIR EN PLEIN ÉCRAN →</span>
          </div>
          <h3 class="article-title">{{ art.title }}</h3>
          <p class="article-subtitle">{{ art.subtitle }}</p>

          <div class="article-content" :class="{ 'has-iframe': Boolean(art.iframeSrc) }">
            <p class="article-body">{{ art.body }}</p>

            <!-- Iframe pour le Casino ou Placeholder Illustration -->
            <figure v-if="art.iframeSrc" class="photo-box iframe-box" @click.stop>
              <div class="iframe-wrapper">
                <iframe
                  :src="art.iframeSrc"
                  :title="art.title"
                  class="article-iframe"
                  loading="lazy"
                ></iframe>
              </div>
              <figcaption>{{ art.imageCaption }}</figcaption>
            </figure>

            <figure v-else class="photo-box small">
              <div class="photo-placeholder">
                <span class="photo-stamp">{{ art.imageTag }}</span>
                <p>[ Emplacement illustration / croquis du carnet ]</p>
              </div>
              <figcaption>{{ art.imageCaption }}</figcaption>
            </figure>
          </div>
        </article>
      </section>

      <!-- PIED DE PAGE -->
      <footer class="paper-footer">
        Fin de l'édition spéciale · Aucune preuve matérielle ne permet à ce jour de confirmer la santé mentale du témoin.
      </footer>
    </main>
  </div>
</template>

<!-- Réactivation du scroll vertical et suppression des marges blanches -->
<style>
html,
body,
#__nuxt {
  margin: 0 !important;
  padding: 0 !important;
  background-color: #000000 !important;
  min-height: 100% !important;
  height: auto !important;
  overflow-x: hidden !important;
  overflow-y: auto !important;
}
</style>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&family=Playfair+Display:wght@700;900&family=JetBrains+Mono:wght@400;600&display=swap');

.newspaper-page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  margin: 0;
  background-color: #000000;
  padding: 2.5rem 1rem 4rem;
  color: #181715;
  font-family: 'Newsreader', Georgia, serif;
}

/* Transition d'arrivée : le journal émerge du noir et vient se poser devant le lecteur */
.sheet {
  box-sizing: border-box;
  max-width: 860px;
  margin: 0 auto;
  background-color: #f3ede2;
  padding: 2.5rem 3rem;
  box-shadow: 0 25px 70px rgba(0, 0, 0, 0.9);
  border: 1px solid #c9bfae;
  opacity: 0;
  transform: translateY(36px) scale(0.96);
  animation: newspaperArrive 1.15s cubic-bezier(0.16, 1, 0.3, 1) 0.15s forwards;
}

@keyframes newspaperArrive {
  0% {
    opacity: 0;
    transform: translateY(42px) scale(0.95);
    filter: brightness(0.4);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: brightness(1);
  }
}

/* En-tête */
.masthead {
  text-align: center;
  border-bottom: 3px double #181715;
  padding-bottom: 1.25rem;
  margin-bottom: 2rem;
}

.meta-bar {
  display: flex;
  justify-content: space-between;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  padding-bottom: 0.6rem;
  margin-bottom: 1rem;
  border-bottom: 1px solid #181715;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #eab308;
}

.dot.ok {
  background: #16a34a;
}

.paper-title {
  font-family: 'Playfair Display', Georgia, serif;
  font-weight: 900;
  font-size: clamp(2.4rem, 6vw, 4rem);
  letter-spacing: 0.05em;
  margin: 0;
  line-height: 1;
}

.paper-subtitle {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  color: #4a453e;
  margin: 0.5rem 0 0;
}

/* La Une */
.front-story {
  margin-bottom: 2.5rem;
}

.kicker {
  display: inline-block;
  background: #181715;
  color: #f3ede2;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  padding: 0.25rem 0.6rem;
  margin-bottom: 0.75rem;
}

.headline {
  font-family: 'Playfair Display', Georgia, serif;
  font-weight: 900;
  font-size: clamp(2.2rem, 5vw, 3.5rem);
  line-height: 1.05;
  text-transform: uppercase;
  margin: 0 0 1rem;
}

.deck {
  font-size: 1.18rem;
  font-style: italic;
  line-height: 1.45;
  color: #38342e;
  margin: 0 0 1.5rem;
}

.intro-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  margin-top: 1.5rem;
  font-size: 1.02rem;
  line-height: 1.65;
  text-align: justify;
}

.intro-columns p {
  margin: 0;
}

/* Placeholders images */
.photo-box {
  margin: 0;
}

.photo-placeholder {
  background: #e5decb;
  border: 1px solid #181715;
  padding: 2rem 1.5rem;
  text-align: center;
  min-height: 190px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.photo-box.small .photo-placeholder {
  min-height: 160px;
  padding: 1.25rem;
}

.photo-stamp {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.68rem;
  font-weight: 600;
  color: #8b1e1e;
  border: 1px solid #8b1e1e;
  padding: 0.15rem 0.45rem;
  margin-bottom: 0.6rem;
}

.photo-placeholder p {
  margin: 0;
  font-size: 0.88rem;
  color: #4a453e;
}

.photo-box figcaption {
  font-size: 0.8rem;
  font-style: italic;
  color: #5c564d;
  margin-top: 0.4rem;
}

/* Iframe intégrée pour le casino */
.iframe-wrapper {
  width: 100%;
  height: 360px;
  border: 1px solid #181715;
  background-color: #09090b;
  overflow: hidden;
}

.article-iframe {
  width: 100%;
  height: 100%;
  border: none;
  display: block;
}

/* Séparateur de section */
.section-divider {
  border-top: 2px solid #181715;
  border-bottom: 1px solid #181715;
  text-align: center;
  padding: 0.45rem 0;
  margin: 2rem 0;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.1em;
}

/* Articles du bas */
.articles-list {
  display: flex;
  flex-direction: column;
  gap: 2.5rem;
}

.news-article {
  padding-bottom: 2.25rem;
  border-bottom: 1px solid #bfb6a6;
}

.news-article:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.news-article.is-clickable {
  cursor: pointer;
  padding: 1.25rem;
  margin: -1.25rem -1.25rem 0.5rem;
  border: 1px solid transparent;
  border-bottom-color: #bfb6a6;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.news-article.is-clickable:hover {
  background-color: rgba(24, 23, 21, 0.04);
  border-color: #181715;
}

.news-article.is-clickable:hover .article-title {
  color: #8b1e1e;
  text-decoration: underline;
}

.article-rubrique {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  font-weight: 600;
  color: #8b1e1e;
  margin-bottom: 0.35rem;
}

.read-more-tag {
  background: #181715;
  color: #f3ede2;
  padding: 0.15rem 0.5rem;
  font-size: 0.65rem;
  letter-spacing: 0.05em;
}

.article-title {
  font-family: 'Playfair Display', Georgia, serif;
  font-weight: 700;
  font-size: 1.7rem;
  line-height: 1.15;
  margin: 0 0 0.5rem;
  transition: color 0.2s ease;
}

.article-subtitle {
  font-size: 1.05rem;
  font-style: italic;
  color: #3d3933;
  margin: 0 0 1.25rem;
}

.article-content {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 1.5rem;
  align-items: start;
}

/* Quand l'article contient l'iframe, on la passe en pleine largeur sous le texte pour qu'elle soit bien jouable */
.article-content.has-iframe {
  grid-template-columns: 1fr;
}

.article-body {
  font-size: 1.02rem;
  line-height: 1.65;
  text-align: justify;
  margin: 0;
}

/* Pied de page */
.paper-footer {
  margin-top: 2.5rem;
  padding-top: 1rem;
  border-top: 2px solid #181715;
  text-align: center;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  color: #5c564d;
}

@media (max-width: 720px) {
  .sheet {
    padding: 1.5rem 1.25rem;
  }

  .intro-columns,
  .article-content {
    grid-template-columns: 1fr;
  }

  .iframe-wrapper {
    height: 280px;
  }
}
</style>