// Gives every reader their own response sequence on the shared demo mocks.
//
// The runtime keeps a separate sequence per X-Mocklet-Session value. The header
// is a detail of how the docs use Mocklet, not part of the API being documented,
// so it is added here, at the transport level: it never shows up in the
// OpenAPI form, the request preview or the generated code samples. Only
// requests to the demo mock origins in docs-mocks.json get it.
import demoMocks from '../docs-mocks.json'

export const SESSION_HEADER = 'X-Mocklet-Session'
const STORAGE_KEY = 'mocklet-docs-session'

const demoOrigins = new Set(
  (demoMocks.mocks as Array<{ base_url: string }>).flatMap((mock) => {
    try {
      return [new URL(mock.base_url).origin]
    } catch {
      return []
    }
  }),
)

// sessionStorage throws when the browser blocks storage (some private modes):
// fall back to an ID that lives as long as the page.
let memoryId: string | null = null

function readStored(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return memoryId
  }
}

function store(id: string): void {
  memoryId = id
  try {
    sessionStorage.setItem(STORAGE_KEY, id)
  } catch {
    // memoryId already holds it
  }
}

function newSessionId(): string {
  // randomUUID output matches the runtime rule: 1-64 characters of [A-Za-z0-9_-].
  return crypto.randomUUID()
}

export function sessionId(): string {
  let id = readStored()
  if (!id) {
    id = newSessionId()
    store(id)
  }
  return id
}

/** Starts the reader's sequences over: the next request gets the first recorded response again. */
export function resetSession(): void {
  store(newSessionId())
}

function requestUrl(input: RequestInfo | URL): URL | null {
  try {
    if (input instanceof Request) return new URL(input.url)
    return new URL(String(input), location.href)
  } catch {
    return null
  }
}

export function isDemoRequest(input: RequestInfo | URL, origins: Set<string> = demoOrigins): boolean {
  const url = requestUrl(input)
  return url !== null && origins.has(url.origin)
}

// The OpenAPI playground sends multipart operations as a JSON string with a bare
// `multipart/form-data` Content-Type (no boundary), which no server can parse.
// For demo requests, rebuild it as a real multipart body.
export function fixMultipart(headers: Headers, body: unknown): BodyInit | null | undefined {
  const type = headers.get('Content-Type') ?? ''
  if (!/^multipart\/form-data\s*$/i.test(type) || typeof body !== 'string') return body as BodyInit | null | undefined
  let fields: unknown
  try {
    fields = JSON.parse(body)
  } catch {
    return body
  }
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return body
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue
    if (typeof value === 'object') form.append(name, new Blob([JSON.stringify(value)], { type: 'application/json' }))
    else form.append(name, String(value))
  }
  // fetch sets Content-Type with the boundary itself.
  headers.delete('Content-Type')
  return form
}

let installed = false

export function installDemoSession(): void {
  if (installed || typeof window === 'undefined' || demoOrigins.size === 0) return
  installed = true
  const originalFetch = window.fetch.bind(window)
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (!isDemoRequest(input)) return originalFetch(input, init)
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
    if (!headers.has(SESSION_HEADER)) headers.set(SESSION_HEADER, sessionId())
    const body = fixMultipart(headers, init?.body)
    return originalFetch(input, { ...init, headers, ...(init && 'body' in init && { body }) })
  }
}
