// An invite link carries a secret. It's moved out of the address as soon as the page opens, so it isn't in
// screenshots, copied addresses or the trip to Google, and is kept for this tab only until it's used.
const KEY = 'rosterreel:invite'
let kept: string | undefined

export function keepInvite(token: string) {
  kept = token
  try {
    sessionStorage.setItem(KEY, token)
  } catch {
    // Storage is blocked. It still works unless Google sign-in reloads the page, and then the link can be opened again.
  }
}
export function heldInvite(): string | undefined {
  try {
    return sessionStorage.getItem(KEY) ?? kept
  } catch {
    return kept
  }
}
export function dropInvite() {
  kept = undefined
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was stored.
  }
}
