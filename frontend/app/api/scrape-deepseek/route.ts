import { NextRequest, NextResponse } from "next/server"

// List of all backend URLs
const BACKENDS = [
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
]

// In-memory state for backend management
// Note: This works for single instance deployments. For multi-instance, consider using Redis.
const backendState = {
  busy: Object.fromEntries(BACKENDS.map((b) => [b, false])),
  lastUsed: Object.fromEntries(BACKENDS.map((b) => [b, 0])),
  requestCount: Object.fromEntries(BACKENDS.map((b) => [b, 0])),
}

async function getAvailableBackend(timeout: number = 120000): Promise<string | null> {
  const startTime = Date.now()

  while (true) {
    // Find available backends sorted by last used time (LRU)
    const available = BACKENDS.filter((b) => !backendState.busy[b])

    if (available.length > 0) {
      // Sort by last used time to distribute load
      available.sort((a, b) => backendState.lastUsed[a] - backendState.lastUsed[b])
      const backend = available[0]
      backendState.busy[backend] = true
      backendState.lastUsed[backend] = Date.now()
      backendState.requestCount[backend]++
      console.log(`[v0] Assigned backend: ${backend}`)
      return backend
    }

    // Check timeout
    const elapsed = Date.now() - startTime
    if (elapsed > timeout) {
      console.warn(`[v0] Timeout waiting for available backend after ${elapsed}ms`)
      return null
    }

    // Wait before checking again
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
}

function releaseBackend(backend: string) {
  backendState.busy[backend] = false
  console.log(`[v0] Released backend: ${backend}`)
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { prompt } = body

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      )
    }

    // Get an available backend
    const backend = await getAvailableBackend(120000)

    if (!backend) {
      return NextResponse.json(
        { error: "All backends are busy. Please try again later." },
        { status: 503 }
      )
    }

    try {
      console.log(`[v0] Forwarding request to ${backend}`)

      // Forward the request to the selected backend with a long timeout (10 minutes)
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 600000)

      const response = await fetch(`${backend}/scrape-deepseek`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (response.ok) {
        const data = await response.json()
        return NextResponse.json(data)
      } else {
        const errorData = await response.json().catch(() => ({}))
        return NextResponse.json(
          { error: errorData.detail || "Backend error" },
          { status: response.status }
        )
      }
    } catch (fetchError) {
      if (fetchError instanceof Error && fetchError.name === "AbortError") {
        console.error(`[v0] Timeout from backend ${backend}`)
        return NextResponse.json(
          { error: "Backend request timed out" },
          { status: 504 }
        )
      }
      console.error(`[v0] Request error to backend ${backend}:`, fetchError)
      return NextResponse.json(
        { error: `Failed to connect to backend: ${fetchError instanceof Error ? fetchError.message : "Unknown error"}` },
        { status: 502 }
      )
    } finally {
      // Always release the backend when done
      releaseBackend(backend)
    }
  } catch (error) {
    console.error("[v0] Error in scrape-deepseek:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    )
  }
}

// Health check endpoint
export async function GET() {
  const available = BACKENDS.filter((b) => !backendState.busy[b]).length
  const total = BACKENDS.length

  return NextResponse.json({
    status: available > 0 ? "healthy" : "degraded",
    service: "deepseek-middleware",
    available_backends: available,
    total_backends: total,
    timestamp: Math.floor(Date.now() / 1000),
  })
}
