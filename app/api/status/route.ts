import { NextResponse } from "next/server"
import { getStatus } from "@/lib/backend-manager"

export async function GET() {
  return NextResponse.json(getStatus())
}
