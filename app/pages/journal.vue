<script setup lang="ts">
const { data: health, pending } = await useFetch('/api/health')

interface JournalArticle {
  slug: string
  link?: string
  iframeSrc?: string
  external?: boolean
  factCheck?: boolean
  isSpecialUnlock?: boolean
  rubrique: string
  title: string
  subtitle: string
  imageTag: string
  imageSrc?: string
  imageCaption: string
  body: string
}

const baseArticles: JournalArticle[] = [
  {
    slug: 'casino-ultra-riches',
    link: '/defis/casino',
    iframeSrc: '/defis/casino',
    external: false,
    rubrique: 'FINANCE & DÉMESURE · CARNET #01',
    title: 'Le « Grand Casino Élysée-Orbite » : la roulette des milliardaires',
    subtitle: 'Fondé par les grandes fortunes actuelles, ce cercle fermé mise désormais les ressources mondiales sur un coup de dés.',
    imageTag: 'APERÇU EN DIRECT · TERMINAL DU CASINO',
    imageCaption: 'FIG. 1 — Interface interactive du casino réservé aux 0,001 % les plus riches.',
    body: 'Las Vegas et Monaco ne suffisaient plus à tromper leur ennui. D’après les feuillets saisis sur le sujet, les milliardaires de notre époque auraient bâti un sanctuaire du jeu réservé aux 0,001 % les plus riches. À l’intérieur, on ne mise plus de simples millions, mais des concessions d’eau potable, des brevets médicaux ou des fuseaux horaires entiers. Le témoin affirme que 94 % de l’économie mondiale y change de main chaque vendredi soir.'
  },
  {
    slug: 'casse-brique-gen-z',
    link: '/defis/casse-briques',
    iframeSrc: '/defis/casse-briques',
    external: false,
    rubrique: 'ADDICTION NUMÉRIQUE · CARNET #02',
    title: '« Brick-Overload » : le casse-brique hypnotique qui a fait basculer toute la Gen Z',
    subtitle: 'Une avalanche de particules, de flashs et d’explosions dopaminergiques qui a paralysé toute une génération devant son écran.',
    imageTag: 'SIMULATION · CARNET #02',
    imageCaption: 'FIG. 2 — Prototype reconstitué de l’application de destruction de briques à hyper-stimulation sensorielle.',
    body: 'Selon le récit du voyageur, tout a commencé par un simple jeu mobile en apparence inoffensif : détruire des rangées de briques. Mais ses concepteurs y avaient calibré un déluge d’effets visuels, de secousses d’écran et de combos sonores déclenchant un pic continu de dopamine. En trois mois, des millions de jeunes de la Gen Z auraient cessé de dormir ou de sortir, rivés jours et nuits à briser des briques jusqu’à l’épuisement nerveux.'
  },
  {
    slug: 'laser-game-cobaye',
    link: 'https://laser-game-evolution.jesse-veluz.fr',
    iframeSrc: 'https://laser-game-evolution.jesse-veluz.fr',
    external: true,
    rubrique: 'EXPÉRIENCE INTERDITE · CARNET #03',
    title: 'Scandale « Laser-Live » : un humain enfermé dans un jeu contrôlé via internet',
    subtitle: 'Ce que les joueurs prenaient pour un avatar numérique était en réalité un véritable prisonnier guidé à distance.',
    imageTag: 'FLUX EN DIRECT · CARNET #03',
    imageSrc: '/images/LaserGame.png',
    imageCaption: 'FIG. 3 — Terminal web permettant de piloter le sujet en temps réel dans l’arène.',
    body: 'C’est l’un des feuillets les plus glaçants de sa mallette. Un studio clandestin aurait lancé un prototype de jeu en ligne accessible depuis un simple navigateur. Les internautes pensaient diriger un personnage virtuel dans un parcours laser ; ils contrôlaient en réalité les mouvements d’un véritable individu retenu captif dans un décor réel, contraint d’obéir aux clics de milliers d’inconnus.'
  },
  {
    slug: 'neuropass-serenite',
    factCheck: true,
    rubrique: 'SANTÉ & TRAVAIL · CARNET #04',
    title: 'Implant « Sérénité+ » : la tristesse et l’esprit critique éradiqués',
    subtitle: 'Un micro-courant cortical remplace vos doutes par une gratitude infinie envers votre employeur.',
    imageTag: 'SCHÉMA #04',
    imageSrc: '/images/serenite.webp',
    imageCaption: 'FIG. 4 — Dessin d’un circuit micro-crânien baptisé « Module de Gratitude Salariale ».',
    body: 'Pourquoi souffrir d’anxiété climatique quand une simple impulsion électrique suffit à produire une euphorie docile ? Dans le futur qu’il décrit, chaque salarié souscrit automatiquement à Sérénité+ (149 €/mois prélevés à la source). Résultat : 100 % des citoyens se déclarent « extrêmement heureux » et aucune grève n’aurait eu lieu depuis quatre ans.'
  },
]

const secretCasinoArticle: JournalArticle = {
  slug: 'carnet-secret-casino',
  isSpecialUnlock: true,
  rubrique: 'ÉDITION DÉBLOQUÉE · CARNET #05',
  title: 'Le 5e Carnet du Casino : l’IA qui lisait dans la tête des joueurs',
  subtitle: 'Un feuillet scellé remporté grâce au Lot Spécial du Grand Casino révèle l’existence d’un croupier algorithmique capable d’anticiper chaque bluff.',
  imageTag: '',
  imageCaption: '',
  body: 'Longtemps resté introuvable dans la mallette du voyageur temporel, ce cinquième carnet vient enfin de refaire surface après avoir été remporté au Grand Casino. On y découvre que les croupiers du futur ne sont plus humains : leurs cerveaux artificiels simulent des centaines de futurs possibles à chaque coup, profilent la psychologie des joueurs en temps réel et savent exactement à quel moment bluffer pour faire plier les plus prudents.',
}

const specialArticleUnlocked = useState<boolean>('casino-special-article-unlocked', () => false)

const articles = computed<JournalArticle[]>(() =>
  specialArticleUnlocked.value ? [...baseArticles, secretCasinoArticle] : baseArticles,
)

function handleUnlockMessage(e: MessageEvent) {
  if (e.data && typeof e.data === 'object' && e.data.type === 'casino-special-article-unlocked') {
    specialArticleUnlocked.value = true
  }
}

function handleStorageSync(e: StorageEvent) {
  if (e.key === 'casino-special-article-unlocked' && e.newValue === 'true') {
    specialArticleUnlocked.value = true
  }
}

onMounted(() => {
  try {
    if (localStorage.getItem('casino-special-article-unlocked') === 'true') {
      specialArticleUnlocked.value = true
    }
  }
  catch {
    // Ignore storage access errors
  }
  window.addEventListener('message', handleUnlockMessage)
  window.addEventListener('storage', handleStorageSync)
})

onUnmounted(() => {
  window.removeEventListener('message', handleUnlockMessage)
  window.removeEventListener('storage', handleStorageSync)
})

// Chiffre du Carnet #04, mis à jour par le contrôle FactCheck (défi BGH).
const sereniteChiffre = useState('serenite-chiffre', () => '100 %')
const bodyOf = (art: JournalArticle) =>
  art.factCheck ? art.body.replace('100 %', sereniteChiffre.value) : art.body

const openArticle = (art: JournalArticle) => {
  if (!art.link) return
  if (art.external) {
    window.open(art.link, '_blank', 'noopener,noreferrer')
  } else {
    navigateTo(art.link)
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
        <h2 class="headline">Un homme revient du futur !!!</h2>

        <p class="deck">
          Retrouvé hagard hier à l'aube avec une mallette de plans impossibles, un inconnu affirme débarquer de 2046. Génie visionnaire ou mythomane en plein délire ? Enquête sur ses troublantes révélations.
        </p>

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
          @click="openArticle(art)"
        >
          <div class="article-rubrique">
            <span>{{ art.rubrique }}</span>
            <span v-if="art.link" class="read-more-tag">
              {{ art.external ? 'OUVRIR LE SITE EXTERNE ↗' : 'OUVRIR EN PLEIN ÉCRAN →' }}
            </span>
          </div>
          <h3 class="article-title">{{ art.title }}</h3>
          <p class="article-subtitle">{{ art.subtitle }}</p>

          <div class="article-content" :class="{ 'has-iframe': Boolean(art.iframeSrc), 'no-figure': !art.iframeSrc && !art.imageSrc && !art.imageTag }">
            <p class="article-body">{{ bodyOf(art) }}</p>

            <!-- Iframe interactive ou Placeholder Illustration -->
            <figure v-if="art.iframeSrc" class="photo-box iframe-box" @click.stop>
              <!-- Image des articles a cadre : masquee a l'ecran, le jeu en iframe la
                   remplace ; le terminal, lui, ne lit pas l'iframe et imprime sa copie. -->
              <img v-if="art.imageSrc" :src="art.imageSrc" :alt="art.imageCaption" class="article-img cadre-image" loading="lazy">
              <div class="iframe-wrapper">
                <iframe
                  :src="art.iframeSrc"
                  :title="art.title"
                  class="article-iframe"
                  loading="lazy"
                  allow="fullscreen"
                ></iframe>
              </div>
              <figcaption>{{ art.imageCaption }}</figcaption>
            </figure>

            <figure v-else-if="art.imageSrc || art.imageTag" class="photo-box small">
              <img v-if="art.imageSrc" :src="art.imageSrc" :alt="art.imageCaption" class="article-img" loading="lazy">
              <div v-else class="photo-placeholder">
                <span class="photo-stamp">{{ art.imageTag }}</span>
                <p>[ Emplacement illustration / croquis du carnet ]</p>
              </div>
              <figcaption>{{ art.imageCaption }}</figcaption>
            </figure>
          </div>

          <FactCheck v-if="art.factCheck" />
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

.article-img {
  display: block;
  width: 100%;
  border: 1px solid #181715;
}

/* Iframes intégrées */
.iframe-wrapper {
  width: 100%;
  height: 400px;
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

/* Pleine largeur sous le texte pour les articles avec iframe */
.article-content.has-iframe,
.article-content.no-figure {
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
    height: 300px;
  }
}

/* Vue seulement par la version texte du site, jamais a l'ecran. */
.cadre-image {
  display: none;
}
</style>