/** The 11-character video id from any normal YouTube link, or nothing if it isn't one. */
export function youtubeId(text: string): string | undefined {
  const link = text.trim()
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`)
  } catch {
    return undefined
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '')
  const [, first, second] = url.pathname.split('/')
  const id =
    host === 'youtu.be' ? first
    : host !== 'youtube.com' ? undefined
    : first === 'watch' ? url.searchParams.get('v')
    : ['shorts', 'live', 'embed'].includes(first) ? second
    : undefined
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : undefined
}

/** The one form the database accepts. */
export const youtubeLink = (id: string) => `https://youtu.be/${id}`
