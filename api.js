// ─────────────────────────────────────────────────────────────────────────────
// api.js
// Llama a la API de Anthropic. La API key se guarda en localStorage
// para no tener que ingresarla cada vez.
// ─────────────────────────────────────────────────────────────────────────────

export function getApiKey() {
  return localStorage.getItem('ns_api_key') || ''
}

export function saveApiKey(key) {
  localStorage.setItem('ns_api_key', key.trim())
}

export async function askClaude(userMsg, system = '') {
  const apiKey = getApiKey()
  if (!apiKey) throw new Error('NO_API_KEY')

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      system,
      messages: [{ role: 'user', content: userMsg }],
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message || `HTTP ${res.status}`)
  }

  const data = await res.json()
  return data.content?.map((b) => b.text || '').join('') || ''
}
