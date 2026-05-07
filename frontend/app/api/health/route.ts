import { NextResponse } from "next/server"

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    service: "resume-builder",
    timestamp: Math.floor(Date.now() / 1000),
  })
}
