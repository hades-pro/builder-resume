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

export async function GET() {
  // Note: This is a simplified version since we can't access the in-memory state
  // from the scrape-deepseek route in a serverless environment.
  // For production with multiple instances, consider using Redis for shared state.
  
  return NextResponse.json({
    available_backends: BACKENDS.length,
    busy_backends: 0,
    total_backends: BACKENDS.length,
    estimated_wait: "immediate",
    note: "Backend state is not shared across serverless instances. Consider using Redis for accurate tracking.",
  })
}
