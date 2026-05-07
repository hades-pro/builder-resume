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
    return NextResponse.json({ backend: backend })

  } catch (error) {
    console.error("API route error:", error)
    if (backend) {
      releaseBackend(backend)
    }
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    )
  }
}
