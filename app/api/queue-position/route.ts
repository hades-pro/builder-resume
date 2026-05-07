import { NextResponse } from "next/server"
import { getStatus } from "@/lib/backend-manager"

export async function GET() {
  const status = getStatus()

  return NextResponse.json({
    available_backends: status.available,
    busy_backends: status.busy,
    total_backends: status.total,
    estimated_wait: status.available > 0 ? "immediate" : "up to 10 minutes",
  })
}
