import { addServerScanDir, createResolver, defineNuxtModule } from '@nuxt/kit'

// Terminal texte pour curl : le module ne dessine rien, il rend les pages du site en texte
// ANSI 80 colonnes, avec les couleurs lues dans le CSS du site. Il ne touche aucun fichier du
// site et ne connait aucun chemin du site : tout passe par les options ci-dessous.
//
//   nuxt.config.ts : modules: ['./terminal'], terminal: { racine: '.defi-page', ... }
//
// Il faut html-to-text (dependencies) et un site rendu cote serveur : une page rendue
// uniquement en navigateur (ClientOnly, ssr: false) est vide pour curl.
export interface TerminalOptions {
  /** Largeur de l'ecran, en colonnes. */
  largeur?: number
  /** Duree de cache d'une page convertie, en secondes. 0 = pas de cache. */
  cache?: number
  /** Selecteur(s) de la zone a rendre, entete et pied exclus. Par defaut : tout le document. */
  racine?: string | string[]
  /** Chemins du terminal vers des pages du site, ex. { '/txt': '/journal' }. */
  raccourcis?: Record<string, string>
  /** Pages affichees dans la barre de navigation du bas, ex. ['/', '/journal']. vide = pas de barre. */
  pages?: string[]
  /** Regex des chemins a laisser au site (JSON des API, assets). */
  exclure?: string[]
  /**
   * Dossier des pre-rendus d'images (une copie texte par `<img>`, 80 colonnes max).
   * Relatif a la racine du site. Vide = pas de pre-rendu, les `<img>` rendent leur alt.
   */
  pixels?: string
}

export default defineNuxtModule<TerminalOptions>({
  meta: { name: 'terminal', configKey: 'terminal', compatibility: { nuxt: '>=3.9' } },
  defaults: {
    largeur: 80,
    cache: 30,
    racine: undefined,
    raccourcis: {},
    pages: [],
    exclure: ['^/api/', '^/_nuxt/', '\\.(json|css|js|png|jpg|svg|ico|txt)$'],
  },
  setup(options, nuxt) {
    (nuxt.options.runtimeConfig as { terminal?: unknown }).terminal = options
    const { resolve } = createResolver(import.meta.url)
    // Les fichiers scannes par Nitro sont virtualises : les imports relatifs entre
    // middleware/ et utils/ ne se resolvent pas, d'ou l'alias.
    nuxt.options.alias['terminal-utils'] = resolve('./serveur/utils')
    // Les pre-rendus d'images appartiennent au site (ils portent ses chemins) : ils sont hors
    // du module, l'option `pixels` les designe. L'import est fait par vers-terminal.ts.
    const pixels = options.pixels ?? 'terminal/pixels'
    nuxt.options.alias['terminal-pixels'] = createResolver(nuxt.options.rootDir).resolve(pixels)
    addServerScanDir(resolve('./serveur'))
  },
})

