export type StreamKind = "hls" | "mp4" | "embed" | "youtube" | "social" | "unknown"

export interface Channel {
  id: string
  name: string
  category: string
  country: string
  logo?: string
  url: string
  kind: StreamKind
  source: "iptv-org" | "public-media" | "scrape"
  website?: string
  quality?: string
}

export interface ScrapedLink {
  url: string
  kind: StreamKind
  label: string
  platform?: string
  thumbnail?: string
}

export interface ScrapeResult {
  sourceUrl: string
  title?: string
  description?: string
  ogImage?: string
  links: ScrapedLink[]
  social: ScrapedLink[]
}

export interface ChannelsResponse {
  channels: Channel[]
  total: number
  categories: string[]
  countries: string[]
  cachedAt: number
}
