import { NextResponse } from "next/server"
import { getAllChannels } from "@/lib/iptv"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category")?.toLowerCase()
  const country = searchParams.get("country")?.toUpperCase()
  const q = searchParams.get("q")?.toLowerCase()
  const limit = Math.min(Number(searchParams.get("limit") || 120), 500)
  const offset = Number(searchParams.get("offset") || 0)

  try {
    const { channels, cachedAt } = await getAllChannels()

    // build facets from the full set
    const categorySet = new Map<string, number>()
    const countrySet = new Map<string, number>()
    for (const c of channels) {
      categorySet.set(c.category, (categorySet.get(c.category) || 0) + 1)
      countrySet.set(c.country, (countrySet.get(c.country) || 0) + 1)
    }

    let filtered = channels
    if (category && category !== "all") {
      filtered = filtered.filter((c) => c.category.toLowerCase() === category)
    }
    if (country && country !== "ALL") {
      filtered = filtered.filter((c) => c.country === country)
    }
    if (q) {
      filtered = filtered.filter(
        (c) => c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q),
      )
    }

    const total = filtered.length
    const page = filtered.slice(offset, offset + limit)

    const categories = [...categorySet.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }))
    const countries = [...countrySet.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }))

    return NextResponse.json({
      channels: page,
      total,
      offset,
      limit,
      categories,
      countries,
      cachedAt,
    })
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message, channels: [], total: 0, categories: [], countries: [] },
      { status: 500 },
    )
  }
}
