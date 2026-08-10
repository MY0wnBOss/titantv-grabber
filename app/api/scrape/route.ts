import { NextResponse } from "next/server"
import { scrapeUrl } from "@/lib/scrape"

export const dynamic = "force-dynamic"
export const maxDuration = 30

export async function POST(request: Request) {
  let body: { url?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  const url = body.url?.trim()
  if (!url) {
    return NextResponse.json({ error: "A URL is required" }, { status: 400 })
  }

  const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`

  try {
    const result = await scrapeUrl(normalized)
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Failed to scrape the URL" },
      { status: 502 },
    )
  }
}
