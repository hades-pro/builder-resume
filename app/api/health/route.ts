import { NextResponse } from "next/server"
import { getStatus } from "@/lib/backend-manager"

export async function GET() {
  const status = getStatus()

  return NextResponse.json({
    status: status.available > 0 ? "healthy" : "degraded",
    service: "deepseek-middleware",
    available_backends: status.available,
    total_backends: status.total,
    timestamp: Math.floor(Date.now() / 1000),
  })
}
