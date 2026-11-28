export const openskyStatesUrl = '/opensky-feed/states/all?extended=1'

export async function fetchOpenSkyStates(fetchImpl: typeof fetch = fetch): Promise<{ payload: unknown; status: number; retryAfterSeconds: number | null; remaining: number | null }> {
  const response = await fetchImpl(openskyStatesUrl)
  const retryHeader = response.headers.get('X-Rate-Limit-Retry-After-Seconds')
  const remainingHeader = response.headers.get('X-Rate-Limit-Remaining')
  const retryAfterSeconds = retryHeader === null ? null : Number(retryHeader)
  const remaining = remainingHeader === null ? null : Number(remainingHeader)
  if (!response.ok) {
    return {
      payload: null,
      status: response.status,
      retryAfterSeconds: Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : null,
      remaining: Number.isFinite(remaining) ? remaining : null,
    }
  }
  return {
    payload: await response.json() as unknown,
    status: response.status,
    retryAfterSeconds: null,
    remaining: Number.isFinite(remaining) ? remaining : null,
  }
}
