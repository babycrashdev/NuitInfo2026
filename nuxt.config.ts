// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-12-02',
  devtools: { enabled: true },

  // Le terminal texte (curl) est greffe ici : le repertoire terminal/ ne contient que du
  // terminal et ne connait rien du musee, tout passe par le bloc terminal ci-dessous.
  modules: ['./terminal'],
  terminal: {
    racine: ['.defi-page', '.museum-showcase', '.intro-overlay', '.story-stage', '.newspaper-page'],
    raccourcis: { '/site': '/defis/musee' },
    // Barre affichee en bas de chaque page texte : la page visitee apparait en gras et colore.
    pages: ['/', '/site', '/defis', '/defis/musee', '/histoire', '/journal', '/defis/lecture-css'],
  },

  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
  },
})
