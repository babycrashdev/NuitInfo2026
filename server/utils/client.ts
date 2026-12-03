// Liste positive : répondre au seul critère « pas de text/html » capturerait l'appel
// interne de useFetch() du SSR (Accept: */*), et la page web se rendrait en texte.
const CLI = /\b(curl|wget|httpie|python-requests|Go-http-client|libwww-perl|aria2|Lynx|links|okhttp|scrapy)\b/i

export const isCli = (userAgent?: string, accept?: string): boolean =>
  !!userAgent && CLI.test(userAgent) && !accept?.includes('text/html')

export const wantsText = (
  userAgent: string | undefined,
  accept: string | undefined,
  format?: unknown,
): boolean =>
  format === 'txt' ? true
  : format === 'html' ? false
  : isCli(userAgent, accept)
