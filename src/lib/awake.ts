/**
 * Keeps the screen on during an export, because phones stop encoding when it sleeps.
 * Also remembers whether the page was hidden, which explains most failures on phones.
 */
export function stayAwake() {
  let hidden = document.hidden
  let over = false
  let lock: WakeLockSentinel | undefined
  // The lock is lost whenever the page is hidden, so ask again on the way back.
  const ask = async () => {
    lock = await navigator.wakeLock?.request('screen').catch(() => undefined)
    if (over) void lock?.release()
  }
  const onChange = () => {
    if (document.hidden) hidden = true
    else void ask()
  }
  document.addEventListener('visibilitychange', onChange)
  void ask()
  return {
    wasHidden: () => hidden,
    stop() {
      over = true
      document.removeEventListener('visibilitychange', onChange)
      void lock?.release()
    },
  }
}
