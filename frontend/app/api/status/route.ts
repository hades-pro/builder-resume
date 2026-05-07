import { NextResponse } from "next/server"

// List of all backend URLs - shared with scrape-deepseek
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

export async function GET() {
  // Check health of all backends in parallel
  const healthChecks = await Promise.allSettled(
    BACKENDS.map(async (backend) => {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 10000)

        const response = await fetch(`${backend}/health`, {
          signal: controller.signal,
        })

        clearTimeout(timeoutId)

        return {
          url: backend,
          status: response.ok ? "available" : "error",
          statusCode: response.status,
        }
      } catch {
        return {
          url: backend,
          status: "unavailable",
          statusCode: null,
        }
      }
    })
  )

  const results = healthChecks.map((result) =>
    result.status === "fulfilled" ? result.value : { url: "unknown", status: "error", statusCode: null }
  )

  const available = results.filter((r) => r.status === "available").length
  const total = BACKENDS.length

  return NextResponse.json({
    total,
    available,
    unavailable: total - available,
    backends: results,
  })
}
