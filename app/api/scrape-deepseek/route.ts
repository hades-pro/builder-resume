import { NextRequest, NextResponse } from "next/server"
import {
  waitForAvailableBackend,
  releaseBackend,
} from "@/lib/backend-manager"

export const maxDuration = 300 // 5 minutes timeout for Vercel

export async function POST(request: NextRequest) {
  let backend: string | null = null

  try {
    const { prompt } = await request.json()

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 })
    }

    // Get an available backend
    backend = await waitForAvailableBackend(120000) // 2 minute timeout

    if (!backend) {
      return NextResponse.json(
        { error: "All backends are busy. Please try again later." },
        { status: 503 }
      )
    }

    console.log(`Forwarding request to ${backend}`)

    // Forward the request to the selected backend
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 600000) // 10 minute timeout

    try {
      const response = await fetch(`${backend}/scrape-deepseek`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return NextResponse.json(
          { error: errorData.detail || `Backend error: ${response.status}` },
          { status: response.status }
        )
      }

      const data = await response.json()
      return NextResponse.json(data)
    } catch (fetchError) {
      clearTimeout(timeoutId)

      if (fetchError instanceof Error && fetchError.name === "AbortError") {
        console.error(`Timeout from backend ${backend}`)
        return NextResponse.json(
          { error: "Backend request timed out" },
          { status: 504 }
        )
      }

      console.error(`Request error to backend ${backend}:`, fetchError)
      return NextResponse.json(
        {
          error: `Failed to connect to backend: ${
            fetchError instanceof Error ? fetchError.message : "Unknown error"
          }`,
        },
        { status: 502 }
      )
    }
  } catch (error) {
    console.error("API route error:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    )
  } finally {
    // Always release the backend when done
    if (backend) {
      releaseBackend(backend)
    }
  }
}
