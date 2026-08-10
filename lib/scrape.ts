import type { ScrapeResult, ScrapedLink, StreamKind } from "./types"

function decode(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\\u002F/gi, "/")
    .replace(/\\\//g, "/")
}

function absolute(base: string, url: string): string | null {
  try {
    return new URL(decode(url), base).toString()
  } catch {
    return null
  }
}

function meta(html: string, prop: string): string | undefined {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`,
    "i",
  )
  const alt = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`,
    "i",
  )
  const m = html.match(re) || html.match(alt)
  return m ? decode(m[1]) : undefined
}

function platformOf(url: string): { platform?: string; kind: StreamKind } {
  const u = url.toLowerCase()
  if (u.includes(".m3u8")) return { kind: "hls" }
  if (u.includes(".mp4")) return { kind: "mp4" }
  if (u.includes("youtube.com") || u.includes("youtu.be")) return { platform: "YouTube", kind: "youtube" }
  if (u.includes("vimeo.com")) return { platform: "Vimeo", kind: "embed" }
  if (u.includes("twitch.tv")) return { platform: "Twitch", kind: "embed" }
  if (u.includes("dailymotion.com")) return { platform: "Dailymotion", kind: "embed" }
  if (u.includes("tiktok.com")) return { platform: "TikTok", kind: "social" }
  if (u.includes("instagram.com")) return { platform: "Instagram", kind: "social" }
  if (u.includes("facebook.com") || u.includes("fb.watch")) return { platform: "Facebook", kind: "social" }
  if (u.includes("twitter.com") || u.includes("x.com")) return { platform: "X", kind: "social" }
  return { kind: "embed" }
}

const SOCIAL_HOSTS = [
  "twitter.com",
  "x.com",
  "instagram.com",
  "tiktok.com",
  "facebook.com",
  "fb.watch",
  "youtube.com",
  "youtu.be",
  "t.me",
  "reddit.com",
  "linkedin.com",
  "threads.net",
]

export async function scrapeUrl(target: string): Promise<ScrapeResult> {
  let base: string
  try {
    base = new URL(target).toString()
  } catch {
    throw new Error("Invalid URL")
  }

  const res = await fetch(base, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml",
    },
    redirect: "follow",
  })
  if (!res.ok) throw new Error(`Request failed with status ${res.status}`)

  const html = await res.text()

  const found = new Map<string, ScrapedLink>()
  const social = new Map<string, ScrapedLink>()

  const add = (rawUrl: string, label: string) => {
    const url = absolute(base, rawUrl)
    if (!url || !/^https?:/i.test(url)) return
    const { platform, kind } = platformOf(url)
    const host = (() => {
      try {
        return new URL(url).hostname.replace(/^www\./, "")
      } catch {
        return ""
      }
    })()
    const isSocial = SOCIAL_HOSTS.some((h) => host === h || host.endsWith("." + h))
    const entry: ScrapedLink = { url, kind, label, platform }
    if (isSocial && kind === "social") {
      if (!social.has(url)) social.set(url, entry)
    } else if (!found.has(url)) {
      found.set(url, entry)
    }
  }

  // direct media in markup + inline scripts
  for (const m of html.matchAll(/https?:\\?\/\\?\/[^\s"'<>()]+?\.m3u8[^\s"'<>()]*/gi)) {
    add(m[0], "HLS stream (.m3u8)")
  }
  for (const m of html.matchAll(/https?:\\?\/\\?\/[^\s"'<>()]+?\.mp4[^\s"'<>()]*/gi)) {
    add(m[0], "MP4 video")
  }

  // <video> / <source>
  for (const m of html.matchAll(/<source[^>]+src=["']([^"']+)["']/gi)) add(m[1], "Source tag")
  for (const m of html.matchAll(/<video[^>]+src=["']([^"']+)["']/gi)) add(m[1], "Video tag")

  // og:video
  const ogVideo = meta(html, "og:video") || meta(html, "og:video:url") || meta(html, "og:video:secure_url")
  if (ogVideo) add(ogVideo, "Open Graph video")

  // iframes (embeds)
  for (const m of html.matchAll(/<iframe[^>]+src=["']([^"']+)["']/gi)) {
    const u = m[1]
    if (/youtube|vimeo|twitch|dailymotion|facebook|player|embed|stream/i.test(u)) {
      add(u, "Embedded player")
    }
  }

  // youtube links in markup
  for (const m of html.matchAll(
    /https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|live\/)|youtu\.be\/)[\w-]+/gi,
  )) {
    add(m[0], "YouTube video")
  }

  // social profile / post links
  for (const m of html.matchAll(/<a[^>]+href=["']([^"']+)["']/gi)) {
    const href = m[1]
    const abs = absolute(base, href)
    if (!abs) continue
    try {
      const host = new URL(abs).hostname.replace(/^www\./, "")
      if (SOCIAL_HOSTS.some((h) => host === h || host.endsWith("." + h))) {
        const { platform } = platformOf(abs)
        if (!social.has(abs)) social.set(abs, { url: abs, kind: "social", label: platform || "Social link", platform })
      }
    } catch {
      // ignore
    }
  }

  return {
    sourceUrl: base,
    title: meta(html, "og:title") || (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? undefined),
    description: meta(html, "og:description") || meta(html, "description"),
    ogImage: meta(html, "og:image"),
    links: [...found.values()],
    social: [...social.values()],
  }
}
