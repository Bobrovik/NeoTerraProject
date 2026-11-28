/** Wait this long after a refresh attempt finishes before starting the next one. */
export const hudRefreshMs = 60_000

/**
 * Runs `refresh` immediately, then again 60 seconds after each attempt finishes.
 * A hidden tab does not start a request; returning to the tab runs a due refresh at once.
 * The returned function clears the pending timer and ignores a late completion.
 */
export function startRefreshCycle(refresh: () => Promise<void>, intervalMs = hudRefreshMs): () => void {
  let stopped = false
  let inFlight = false
  let timer = 0
  let dueAt = 0

  const schedule = () => {
    window.clearTimeout(timer)
    dueAt = Date.now() + intervalMs
    timer = window.setTimeout(() => {
      void execute()
    }, intervalMs)
  }

  const execute = async () => {
    if (stopped || inFlight) {
      return
    }
    if (document.visibilityState === 'hidden') {
      dueAt = Date.now()
      return
    }
    inFlight = true
    try {
      await refresh()
    } finally {
      inFlight = false
      if (!stopped) {
        schedule()
      }
    }
  }

  const onVisibility = () => {
    if (stopped || document.visibilityState !== 'visible' || inFlight) {
      return
    }
    if (dueAt !== 0 && Date.now() >= dueAt) {
      window.clearTimeout(timer)
      void execute()
    }
  }

  document.addEventListener('visibilitychange', onVisibility)
  void execute()

  return () => {
    stopped = true
    window.clearTimeout(timer)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}