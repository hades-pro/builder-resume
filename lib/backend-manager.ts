// List of all backend URLs
export const BACKENDS = [
  "https://pdf-backend-sw75.onrender.com",
  "https://pdf-backend-sc0u.onrender.com",
  "https://pdf-backend-0p97.onrender.com",
  "https://pdf-backend-6qla.onrender.com",
  "https://pdf-backend-32n1.onrender.com",
  "https://pdf-backend-6731.onrender.com",
  "https://pdf-backend-sycn.onrender.com",
  "https://pdf-backend-dvjx.onrender.com",
  "https://pdf-backend-fvqd.onrender.com",
  "https://pdf-backend-1ye1.onrender.com",
  "https://pdf-backend-5iej.onrender.com",
  "https://pdf-backend-0vjn.onrender.com",
  "https://pdf-backend-aa8d.onrender.com",
  "https://pdf-backend-19ud.onrender.com",
  "https://pdf-backend-bs4o.onrender.com",
  "https://pdf-backend-oirj.onrender.com",
]

// In-memory state for backend management
// Note: In serverless environments, this state may not persist across invocations
// For production, consider using Redis or another shared state store
const busy: Record<string, boolean> = {}
const lastUsed: Record<string, number> = {}
const requestCount: Record<string, number> = {}

// Initialize state
BACKENDS.forEach((backend) => {
  busy[backend] = false
  lastUsed[backend] = 0
  requestCount[backend] = 0
})

export interface BackendStatus {
  total: number
  available: number
  busy: number
  backends: Array<{
    url: string
    busy: boolean
    lastUsed: number
    requestCount: number
  }>
}

export function getStatus(): BackendStatus {
  return {
    total: BACKENDS.length,
    available: BACKENDS.filter((b) => !busy[b]).length,
    busy: BACKENDS.filter((b) => busy[b]).length,
    backends: BACKENDS.map((b) => ({
      url: b,
      busy: busy[b],
      lastUsed: lastUsed[b],
      requestCount: requestCount[b],
    })),
  }
}

export function getAvailableBackend(): string | null {
  // Find available backends sorted by last used time (LRU)
  const available = BACKENDS.filter((b) => !busy[b])

  if (available.length === 0) {
    return null
  }

  // Sort by last used time to distribute load
  available.sort((a, b) => lastUsed[a] - lastUsed[b])
  const backend = available[0]

  // Mark as busy
  busy[backend] = true
  lastUsed[backend] = Date.now()
  requestCount[backend] += 1

  console.log(`Assigned backend: ${backend}`)
  return backend
}

export function releaseBackend(backend: string): void {
  busy[backend] = false
  console.log(`Released backend: ${backend}`)
}

export async function waitForAvailableBackend(
  timeoutMs: number = 120000
): Promise<string | null> {
  const startTime = Date.now()

  while (true) {
    const backend = getAvailableBackend()
    if (backend) {
      return backend
    }

    const elapsed = Date.now() - startTime
    if (elapsed > timeoutMs) {
      console.warn(`Timeout waiting for available backend after ${elapsed}ms`)
      return null
    }

    // Log waiting status periodically
    if (Math.floor(elapsed / 1000) % 10 === 0 && elapsed > 0) {
      const busyCount = BACKENDS.filter((b) => busy[b]).length
      console.log(
        `Waiting for backend... ${busyCount}/${BACKENDS.length} busy, waited ${elapsed}ms`
      )
    }

    // Wait before checking again
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
}
