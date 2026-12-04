import { useState } from 'react'
import { Info } from 'lucide-react'
import type { ImageHotspot } from '../data/exhibitVisuals'

interface HotspotImageProps {
  src: string
  alt: string
  caption?: string
  hotspots?: ImageHotspot[]
  aspectClass?: string
}

export function HotspotImage({
  src,
  alt,
  caption,
  hotspots = [],
  aspectClass = 'aspect-[16/10]',
}: HotspotImageProps) {
  const [activeId, setActiveId] = useState<string | null>(hotspots[0]?.id ?? null)
  const activeHotspot = hotspots.find((h) => h.id === activeId) ?? null

  return (
    <figure className="space-y-3">
      <div
        className={`relative overflow-hidden rounded-2xl border border-[var(--fh-border)] bg-[var(--fh-surface)] ${aspectClass}`}
      >
        <img src={src} alt={alt} className="w-full h-full object-cover" loading="lazy" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050811]/45 via-transparent to-transparent" />
        {hotspots.map((spot, idx) => {
          const isActive = spot.id === activeId
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => setActiveId(isActive ? null : spot.id)}
              aria-label={`Inspection marker ${idx + 1}: ${spot.title}`}
              aria-expanded={isActive}
              style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full font-mono text-xs font-bold flex items-center justify-center border-2 transition-all shadow-lg ${
                isActive
                  ? 'bg-[#22D3EE] text-[#050811] border-white scale-110 ring-4 ring-[#22D3EE]/35'
                  : 'bg-[#0B1325]/90 text-[#F5F2EA] border-[#D4AF63] hover:scale-110'
              }`}
            >
              {idx + 1}
            </button>
          )
        })}
      </div>

      {activeHotspot && (
        <div className="p-4 rounded-xl bg-[var(--fh-surface-alt)] border border-[var(--fh-border)] flex items-start gap-3">
          <Info className="w-4 h-4 text-[var(--fh-cyan)] shrink-0 mt-0.5" />
          <div>
            <p className="font-display font-bold text-lg text-[var(--fh-text)] leading-snug">
              {activeHotspot.title}
            </p>
            <p className="text-xs sm:text-sm text-[var(--fh-muted)] mt-0.5 leading-relaxed">
              {activeHotspot.detail}
            </p>
          </div>
        </div>
      )}

      {caption && (
        <figcaption className="text-[11px] font-mono text-[var(--fh-muted)] italic px-1">
          {caption}
        </figcaption>
      )}
    </figure>
  )
}
