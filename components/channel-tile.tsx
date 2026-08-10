"use client"

import type { Channel } from "@/lib/types"
import { Tv, Play } from "lucide-react"

export function ChannelTile({
  channel,
  active,
  onSelect,
}: {
  channel: Channel
  active: boolean
  onSelect: (c: Channel) => void
}) {
  return (
    <button
      onClick={() => onSelect(channel)}
      className={`group relative flex flex-col overflow-hidden rounded-sm border text-left transition-colors ${
        active
          ? "border-signal bg-surface-2"
          : "border-border bg-surface hover:border-muted-foreground/50 hover:bg-surface-2"
      }`}
    >
      <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-background">
        {channel.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={channel.logo || "/placeholder.svg"}
            alt=""
            crossOrigin="anonymous"
            className="max-h-[60%] max-w-[70%] object-contain opacity-90 transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              ;(e.currentTarget as HTMLImageElement).style.display = "none"
            }}
          />
        ) : (
          <Tv className="h-7 w-7 text-muted-foreground" />
        )}

        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-signal text-signal-foreground">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </div>

        {active && (
          <div className="absolute left-2 top-2 flex items-center gap-1 rounded-sm bg-live px-1.5 py-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-foreground animate-live" />
            <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-foreground">Live</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 p-2.5">
        <p className="truncate font-mono text-xs font-medium text-foreground">{channel.name}</p>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            {channel.category}
          </span>
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-signal">
            {channel.country}
          </span>
        </div>
      </div>
    </button>
  )
}
