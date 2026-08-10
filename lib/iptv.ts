import type { Channel } from "./types"
import { curatedChannels } from "./curated"

const API = "https://iptv-org.github.io/api"
const TTL = 1000 * 60 * 60 // 1 hour

interface RawChannel {
  id: string
  name: string
  country: string
  categories: string[]
  website?: string
  logo?: string
  closed?: string | null
  is_nsfw?: boolean
}

interface RawStream {
  channel: string | null
  url: string
  quality?: string | null
}

interface Cache {
  channels: Channel[]
  cachedAt: number
}

// module-level in-memory cache (per server instance)
let cache: Cache | null = null
let inflight: Promise<Channel[]> | null = null

function titleCase(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase())
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API}/${path}`, {
    headers: { "user-agent": "signal-grabber/1.0" },
    // let Next cache the upstream fetch for an hour too
    next: { revalidate: 3600 },
  })
  if (!res.ok) throw new Error(`Failed to fetch ${path}: ${res.status}`)
  return res.json() as Promise<T>
}

async function build(): Promise<Channel[]> {
  const [rawChannels, rawStreams] = await Promise.all([
    fetchJson<RawChannel[]>("channels.json"),
    fetchJson<RawStream[]>("streams.json"),
  ])

  const byId = new Map<string, RawChannel>()
  for (const c of rawChannels) {
    if (c.closed) continue
    if (c.is_nsfw) continue
    byId.set(c.id, c)
  }

  // keep first working-looking stream per channel
  const seen = new Set<string>()
  const out: Channel[] = []

  for (const s of rawStreams) {
    if (!s.channel || !s.url) continue
    if (seen.has(s.channel)) continue
    const meta = byId.get(s.channel)
    if (!meta) continue
    if (!s.url.includes(".m3u8")) continue
    seen.add(s.channel)

    const category = meta.categories?.[0] ? titleCase(meta.categories[0]) : "General"

    out.push({
      id: meta.id,
      name: meta.name,
      category,
      country: meta.country || "INT",
      logo: meta.logo,
      url: s.url,
      kind: "hls",
      source: "iptv-org",
      website: meta.website,
      quality: s.quality || undefined,
    })
  }

  // prepend curated featured streams (dedupe by name)
  const names = new Set(out.map((c) => c.name.toLowerCase()))
  const featured = curatedChannels.filter((c) => !names.has(c.name.toLowerCase()))

  return [...featured, ...out]
}

export async function getAllChannels(): Promise<{ channels: Channel[]; cachedAt: number }> {
  if (cache && Date.now() - cache.cachedAt < TTL) {
    return { channels: cache.channels, cachedAt: cache.cachedAt }
  }

  if (!inflight) {
    inflight = build()
      .then((channels) => {
        cache = { channels, cachedAt: Date.now() }
        inflight = null
        return channels
      })
      .catch((err) => {
        inflight = null
        // fall back to curated set on failure
        if (!cache) cache = { channels: curatedChannels, cachedAt: Date.now() }
        console.log("[v0] iptv build failed, using curated fallback:", (err as Error).message)
        return cache.channels
      })
  }

  const channels = await inflight
  return { channels, cachedAt: cache?.cachedAt ?? Date.now() }
}
