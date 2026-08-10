"use client"

import { useEffect, useRef, useState } from "react"
import Hls from "hls.js"
import type { Channel } from "@/lib/types"
import { Volume2, VolumeX, Maximize2, RadioTower, AlertTriangle, Loader2, ExternalLink } from "lucide-react"

export function Player({ channel }: { channel: Channel | null }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "error">("idle")
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !channel) {
      setStatus("idle")
      return
    }

    // embeds/social/youtube are not directly playable in <video>
    if (channel.kind !== "hls" && channel.kind !== "mp4") {
      setStatus("idle")
      return
    }

    setStatus("loading")
    let hls: Hls | null = null

    const onPlaying = () => setStatus("playing")
    video.addEventListener("playing", onPlaying)

    if (channel.kind === "mp4") {
      video.src = channel.url
      video.play().catch(() => {})
    } else if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, lowLatencyMode: true, backBufferLength: 30 })
      hls.loadSource(channel.url)
      hls.attachMedia(video)
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {})
      })
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) setStatus("error")
      })
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari native HLS
      video.src = channel.url
      video.play().catch(() => {})
    } else {
      setStatus("error")
    }

    return () => {
      video.removeEventListener("playing", onPlaying)
      if (hls) hls.destroy()
      video.removeAttribute("src")
      video.load()
    }
  }, [channel])

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
  }

  const goFullscreen = () => {
    containerRef.current?.requestFullscreen?.()
  }

  const notPlayable = channel && channel.kind !== "hls" && channel.kind !== "mp4"

  return (
    <div className="flex flex-col">
      <div
        ref={containerRef}
        className="relative aspect-video w-full overflow-hidden rounded-sm border border-border bg-black"
      >
        {/* scanline sheen */}
        <div className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.15)_100%)]" />

        <video
          ref={videoRef}
          className="h-full w-full object-contain"
          playsInline
          muted={muted}
          controls={false}
        />

        {status === "idle" && !channel && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <RadioTower className="h-8 w-8" />
            <p className="font-mono text-xs uppercase tracking-widest">No signal selected</p>
          </div>
        )}

        {notPlayable && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <ExternalLink className="h-8 w-8 text-signal" />
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              {channel?.kind} link — open externally
            </p>
            <a
              href={channel?.url}
              target="_blank"
              rel="noreferrer noopener"
              className="rounded-sm bg-signal px-4 py-2 font-mono text-xs font-medium uppercase tracking-wide text-signal-foreground transition-opacity hover:opacity-90"
            >
              Open {channel?.platform ?? "link"}
            </a>
          </div>
        )}

        {status === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Loader2 className="h-8 w-8 animate-spin text-signal" />
          </div>
        )}

        {status === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-live" />
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Stream offline or geo-blocked
            </p>
          </div>
        )}

        {/* on-air badge */}
        {status === "playing" && (
          <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-sm bg-black/60 px-2 py-1 backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-live animate-live" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-foreground">
              On Air
            </span>
          </div>
        )}

        {/* controls */}
        {(status === "playing" || status === "loading") && (
          <div className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-end gap-2 bg-gradient-to-t from-black/70 to-transparent p-3">
            <button
              onClick={toggleMute}
              className="rounded-sm bg-black/50 p-2 text-foreground transition-colors hover:bg-black/80"
              aria-label={muted ? "Unmute" : "Mute"}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              onClick={goFullscreen}
              className="rounded-sm bg-black/50 p-2 text-foreground transition-colors hover:bg-black/80"
              aria-label="Fullscreen"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* now playing bar */}
      <div className="mt-3 flex items-start justify-between gap-4 border-t border-border pt-3">
        <div className="min-w-0">
          <p className="truncate font-mono text-sm font-medium text-foreground">
            {channel ? channel.name : "—"}
          </p>
          <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            {channel ? `${channel.category} · ${channel.country} · ${channel.source}` : "Select a channel to begin"}
          </p>
        </div>
        {channel?.website && (
          <a
            href={channel.website}
            target="_blank"
            rel="noreferrer noopener"
            className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-signal hover:underline"
          >
            Source ↗
          </a>
        )}
      </div>
    </div>
  )
}
