// Login and session replies carry the CSRF token. It is kept in memory only.
let csrfToken = null

/** Calls the backend. Failures throw an Error with the server's message and `status`. */
export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(csrfToken && method !== 'GET' && { 'X-CSRF-Token': csrfToken }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null)

  const result = await response?.json().catch(() => null)

  if (!response?.ok || !result) {
    const error = new Error(result?.message || 'Something went wrong. Please try again.')
    error.status = response?.status
    throw error
  }

  if (result.csrfToken) csrfToken = result.csrfToken
  return result
}
