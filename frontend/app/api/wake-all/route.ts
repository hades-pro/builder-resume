import { NextResponse } from "next/server"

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

export async function POST() {
  // Wake all backends by hitting their health endpoints
  const results = await Promise.allSettled(
    BACKENDS.map(async (backend) => {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 30000)

        const response = await fetch(`${backend}/health`, {
          signal: controller.signal,
        })

        clearTimeout(timeoutId)

        if (response.ok) {
          const data = await response.json()
          return {
            backend,
            status: "awake",
            response: data,
          }
        } else {
          return {
            backend,
            status: "error",
            error: `HTTP ${response.status}`,
          }
        }
      } catch (error) {
        return {
          backend,
          status: "error",
          error: error instanceof Error ? error.message : "Unknown error",
        }
      }
    })
  )

  const formattedResults = results.map((result) =>
    result.status === "fulfilled" ? result.value : { backend: "unknown", status: "error", error: "Promise rejected" }
  )

  const awakeCount = formattedResults.filter((r) => r.status === "awake").length

  return NextResponse.json({
    message: `Woke ${awakeCount}/${BACKENDS.length} backends`,
    results: formattedResults,
  })
}
