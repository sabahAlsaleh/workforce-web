export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ett oväntat fel inträffade.'
}
export async function apiRequest<T>(base: string, path: string, method = 'GET', body?: unknown): Promise<T> {
  if (!base) throw new Error('API är inte konfigurerat.')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(base.replace(/\/$/, '') + path, {
      method, signal: controller.signal,
      headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!response.ok) {
      // Use local messages so the UI does not depend on the API's error body.
      if ([400, 422].includes(response.status)) throw new Error('API avvisade uppgifterna. Kontrollera fälten och försök igen.')
      if (response.status === 409) throw new Error('Åtgärden strider mot backendens regler. Posten kan redan finnas eller vara kopplad till tidrapporter.')
      if (response.status === 404) throw new Error('Posten hittades inte. Läs in listan igen.')
      throw new Error('API kunde inte slutföra begäran (HTTP ' + response.status + ').')
    }
    if (response.status === 204) return undefined as T
    // Await parsing here so invalid JSON is handled by this catch block.
    return await response.json() as T
  } catch (error) {
    if (error instanceof TypeError || (error instanceof Error && error.name === 'AbortError')) throw new Error('API kan inte nås. Kontrollera anslutning, API-adress och CORS och försök igen.')
    if (error instanceof SyntaxError) throw new Error('API returnerade ett ogiltigt JSON-svar.')
    throw error
  } finally {
    clearTimeout(timeout)
  }
}
