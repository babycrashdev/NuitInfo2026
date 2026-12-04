// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-12-02',
  devtools: { enabled: true },

  // Le terminal texte (curl) est greffe ici : le repertoire terminal/ ne contient que du
  // terminal et ne connait rien du site, tout passe par le bloc terminal ci-dessous.
  modules: ['./terminal'],
  terminal: {
    racine: ['.omnipote-home', '.casino-page', '.defi-page', '.story-screen', '.newspaper-page'],
    raccourcis: {},
    // Copie texte de chaque <img>, 80 colonnes max : node outillage/pixeliser.mjs.
    pixels: 'outillage/pixels',
    // Barre affichee en bas de chaque page texte : la page visitee apparait en gras et colore.
    pages: ['/', '/defis/casino', '/defis/casse-briques', '/defis/exemple', '/histoire', '/journal'],
  },

  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
  },
})
