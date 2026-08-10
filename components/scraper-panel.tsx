"use client"

import { useState } from "react"
import type { Channel, ScrapeResult, ScrapedLink } from "@/lib/types"
import {
  Search,
  Loader2,
  Link2,
  Film,
  Radio,
  Youtube,
  Share2,
  Play,
  Copy,
  Check,
  AlertTriangle,
} from "lucide-react"

function kindIcon(kind: ScrapedLink["kind"]) {
  switch (kind) {
    case "hls":
      return <Radio className="h-3.5 w-3.5" />
    case "mp4":
      return <Film className="h-3.5 w-3.5" />
    case "youtube":
      return <Youtube className="h-3.5 w-3.5" />
    case "social":
      return <Share2 className="h-3.5 w-3.5" />
    default:
      return <Link2 className="h-3.5 w-3.5" />
  }
}

function LinkRow({
  link,
  onPlay,
}: {
  link: ScrapedLink
  onPlay: (c: Channel) => void
}) {
  const [copied, setCopied] = useState(false)
  const playable = link.kind === "hls" || link.kind === "mp4"

  const copy = async () => {
    await navigator.clipboard.writeText(link.url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }

  return (
    <div className="flex items-center gap-3 border-b border-border px-3 py-2.5 last:border-b-0 hover:bg-surface-2">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-muted text-signal">
        {kindIcon(link.kind)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-xs text-foreground">{link.url}</p>
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {link.platform || link.label} · {link.kind}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {playable && (
          <button
            onClick={() =>
              onPlay({
                id: link.url,
                name: link.label || "Scraped stream",
                category: "Scraped",
                country: "—",
                url: link.url,
                kind: link.kind,
                source: "scrape",
                platform: link.platform,
              } as Channel)
            }
            className="flex items-center gap-1 rounded-sm bg-signal px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-wide text-signal-foreground hover:opacity-90"
          >
            <Play className="h-3 w-3 fill-current" /> Play
          </button>
        )}
        <a
          href={link.url}
          target="_blank"
          rel="noreferrer noopener"
          className="rounded-sm border border-border px-2 py-1 font-mono text-[10px] uppercase tracking-wide text-muted-foreground hover:text-foreground"
        >
          Open
        </a>
        <button
          onClick={copy}
          className="rounded-sm border border-border p-1.5 text-muted-foreground hover:text-foreground"
          aria-label="Copy link"
        >
          {copied ? <Check className="h-3 w-3 text-signal" /> : <Copy className="h-3 w-3" />}
        </button>
      </div>
    </div>
  )
}

export function ScraperPanel({ onPlay }: { onPlay: (c: Channel) => void }) {
  const [url, setUrl] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ScrapeResult | null>(null)

  const run = async () => {
    if (!url.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Scrape failed")
      setResult(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-mono text-sm font-semibold uppercase tracking-widest text-foreground">
          Link Extractor
        </h2>
        <p className="mt-1 font-mono text-[11px] leading-relaxed text-muted-foreground">
          Paste any page URL to extract HLS streams, MP4 files, embedded players, YouTube videos and social links.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex flex-1 items-center gap-2 rounded-sm border border-border bg-surface px-3 focus-within:border-signal">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229) run()
            }}
            placeholder="https://example.com/watch"
            className="w-full bg-transparent py-2.5 font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>
        <button
          onClick={run}
          disabled={loading || !url.trim()}
          className="flex items-center justify-center gap-2 rounded-sm bg-signal px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-signal-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Scrape
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-sm border border-live/40 bg-live/10 px-3 py-2.5 font-mono text-xs text-foreground">
          <AlertTriangle className="h-4 w-4 shrink-0 text-live" />
          {error}
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-4">
          <div className="flex gap-3 rounded-sm border border-border bg-surface p-3">
            {result.ogImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={result.ogImage || "/placeholder.svg"}
                alt=""
                crossOrigin="anonymous"
                className="h-16 w-28 shrink-0 rounded-sm object-cover"
                onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
              />
            )}
            <div className="min-w-0">
              <p className="truncate font-mono text-sm font-medium text-foreground">
                {result.title || "Untitled page"}
              </p>
              <p className="mt-1 line-clamp-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
                {result.description || result.sourceUrl}
              </p>
            </div>
          </div>

          <Section title={`Media & Streams (${result.links.length})`} empty="No direct media links found.">
            {result.links.map((l) => (
              <LinkRow key={l.url} link={l} onPlay={onPlay} />
            ))}
          </Section>

          <Section title={`Social Links (${result.social.length})`} empty="No social links found.">
            {result.social.map((l) => (
              <LinkRow key={l.url} link={l} onPlay={onPlay} />
            ))}
          </Section>
        </div>
      )}
    </div>
  )
}

function Section({
  title,
  empty,
  children,
}: {
  title: string
  empty: string
  children: React.ReactNode
}) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children)
  return (
    <div className="overflow-hidden rounded-sm border border-border bg-surface">
      <div className="border-b border-border bg-surface-2 px-3 py-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-signal">{title}</span>
      </div>
      {hasChildren ? (
        <div>{children}</div>
      ) : (
        <p className="px-3 py-4 font-mono text-[11px] text-muted-foreground">{empty}</p>
      )}
    </div>
  )
}
