import { NextRequest, NextResponse } from "next/server"
import {
  releaseBackend,
} from "@/lib/backend-manager"

export const maxDuration = 300 // 5 minutes timeout for Vercel

export async function POST(request: NextRequest) {
  const { backend } = await request.json()

  if (!backend) {
    return NextResponse.json({status: 200})
  }

  releaseBackend(backend)
  return NextResponse.json({status: 200})
}
