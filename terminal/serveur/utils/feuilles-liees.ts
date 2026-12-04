// Feuilles de style lies par le HTML rendu.
// En production, Nuxt sort la plupart des styles en fichier <link rel="stylesheet"> : le
// lecteur CSS ne voit que le HTML, donc sans ce ramassage les pages converties sortent sans
// couleur. Les href sont recuperes dans le HTML, charges par le meme chemin interne que la
// page, et gardes : un nom de fichier Nuxt est empreinte, son contenu ne change pas.

const TAILLE_MAX = 24
const TAILLE_FICHIER_MAX = 400_000
const feuilles = new Map<string, string>()

const charge = async (href: string) => {
  const connue = feuilles.get(href)
  if (connue !== undefined) return connue
  const reponse = await useNitroApp().localFetch(href, { headers: { accept: 'text/css' } }).catch(() => null)
  const css = reponse && reponse.status < 400 ? await reponse.text() : ''
  // Une feuille trop lourde ou absente ne doit pas trainer a chaque conversion.
  const valeur = css.length > TAILLE_FICHIER_MAX ? '' : css
  if (feuilles.size >= TAILLE_MAX) feuilles.clear()
  feuilles.set(href, valeur)
  return valeur
}

export const terminalFeuillesLiees = async (html: string): Promise<string> => {
  const hrefs = [...new Set(
    [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/g)]
      .map((balise) => /href=["']([^"']+)["']/.exec(balise[0])?.[1])
      .filter((href): href is string => !!href && href.startsWith('/') && href.endsWith('.css')),
  )]
  return (await Promise.all(hrefs.map(charge))).join('\n')
}
