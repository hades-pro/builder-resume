import { NextResponse } from "next/server"
import { BACKENDS } from "@/lib/backend-manager"

export const maxDuration = 60 // 1 minute timeout

export async function POST() {
  const results: Array<{
    backend: string
    status: string
    response?: unknown
    error?: string
  }> = []

  // Wake all backends in parallel
  const promises = BACKENDS.map(async (backend) => {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout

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

  const settledResults = await Promise.all(promises)
  results.push(...settledResults)

  const awakeCount = results.filter((r) => r.status === "awake").length

  return NextResponse.json({
    message: `Woke ${awakeCount}/${BACKENDS.length} backends`,
    results,
  })
}
