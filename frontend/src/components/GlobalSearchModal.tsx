import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Compass, Layers, Search, Sparkles, Wrench, X } from 'lucide-react'
import { museumApi } from '../services/api'
import { MUSEUM_ROOMS, useMuseumExperience } from '../context/MuseumExperienceContext'
import type { GlobalSearchResult } from '../types/api'

export function GlobalSearchModal() {
  const { searchOpen, setSearchOpen } = useMuseumExperience()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GlobalSearchResult | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!searchOpen) return
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setResults(null)
      return
    }
    const timer = window.setTimeout(() => {
      setLoading(true)
      museumApi
        .globalSearch(trimmed)
        .then(setResults)
        .catch(() => setResults(null))
        .finally(() => setLoading(false))
    }, 220)
    return () => window.clearTimeout(timer)
  }, [query, searchOpen])

  if (!searchOpen) return null

  const roomMatches =
    query.trim().length >= 2
      ? MUSEUM_ROOMS.filter(
          (r) =>
            r.title.toLowerCase().includes(query.toLowerCase()) ||
            r.subtitle.toLowerCase().includes(query.toLowerCase()) ||
            r.wing.toLowerCase().includes(query.toLowerCase()),
        )
      : MUSEUM_ROOMS.slice(0, 6)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-search-title"
      className="fixed inset-0 z-50 bg-[#050811]/75 backdrop-blur-md flex items-start justify-center p-4 pt-16 sm:pt-24"
    >
      <div className="fh-panel max-w-3xl w-full overflow-hidden shadow-gallery">
        <div className="p-4 sm:p-5 border-b border-[var(--fh-border-subtle)] flex items-center gap-3">
          <Search className="w-5 h-5 text-[var(--fh-cyan)] shrink-0" />
          <input
            id="global-search-title"
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exhibitions, 2046 innovations, archives, circular gear, or wings..."
            className="flex-1 bg-transparent text-sm sm:text-base text-[var(--fh-text)] placeholder:text-[var(--fh-muted)] outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close global search"
            className="p-1.5 rounded-lg border border-[var(--fh-border-subtle)] text-[var(--fh-muted)] hover:text-[var(--fh-text)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[68vh] overflow-y-auto p-5 space-y-6">
          {loading && (
            <p className="text-xs font-mono text-[var(--fh-cyan)] animate-pulse">
              Scanning MEMORA // HUMANITY 2046 archives...
            </p>
          )}

          {roomMatches.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-mono uppercase tracking-widest text-[var(--fh-gold)] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" /> Museum Wings &amp; Signature Labs
              </h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {roomMatches.map((room) => (
                  <Link
                    key={room.id}
                    to={room.route}
                    onClick={() => setSearchOpen(false)}
                    className="fh-card p-3 flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] text-[var(--fh-cyan)]">{room.code}</span>
                      <p className="font-semibold text-sm text-[var(--fh-text)] truncate">{room.title}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[var(--fh-muted)] group-hover:text-[var(--fh-gold)] shrink-0" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results && (
            <>
              {results.innovations.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-mono uppercase tracking-widest text-[var(--fh-emerald)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Innovations &amp; Artifacts ({results.innovations.length})
                  </h3>
                  <div className="space-y-2">
                    {results.innovations.map((inn) => (
                      <Link
                        key={inn.id}
                        to={`/museum?exhibition=${inn.exhibition_id}`}
                        onClick={() => setSearchOpen(false)}
                        className="fh-card p-3 block"
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono text-[var(--fh-muted)]">
                          <span className="text-[var(--fh-emerald)]">{inn.artifact_code}</span>
                          <span>Horizon {inn.year_horizon} • TRL {inn.trl_level}/9</span>
                        </div>
                        <p className="font-semibold text-sm text-[var(--fh-text)] mt-0.5">{inn.title}</p>
                        <p className="text-xs text-[var(--fh-muted)] line-clamp-1">{inn.summary}</p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {results.exhibitions.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-mono uppercase tracking-widest text-[var(--fh-gold)] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> Exhibitions ({results.exhibitions.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {results.exhibitions.map((ex) => (
                      <Link
                        key={ex.id}
                        to={`/museum?exhibition=${ex.id}`}
                        onClick={() => setSearchOpen(false)}
                        className="fh-card p-3 block"
                      >
                        <p className="font-mono text-[10px] text-[var(--fh-gold)]">{ex.location_wing}</p>
                        <p className="font-semibold text-sm text-[var(--fh-text)]">{ex.title}</p>
                        <p className="text-xs text-[var(--fh-muted)] line-clamp-1">{ex.subtitle}</p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {results.knowledge_articles.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-mono uppercase tracking-widest text-[var(--fh-cyan)] flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" /> IMPACT AI Dossiers ({results.knowledge_articles.length})
                  </h3>
                  <div className="space-y-2">
                    {results.knowledge_articles.map((art) => (
                      <Link
                        key={art.id}
                        to="/impact-ai"
                        onClick={() => setSearchOpen(false)}
                        className="fh-card p-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-semibold text-sm text-[var(--fh-text)]">{art.title}</p>
                          <p className="text-[11px] font-mono text-[var(--fh-muted)]">{art.source_reference}</p>
                        </div>
                        <span className="font-mono text-xs text-[var(--fh-cyan)]">
                          {Math.round(art.relevance_score * 100)}%
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {results.sport_products.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-mono uppercase tracking-widest text-[var(--fh-emerald)] flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5" /> Circular Sport Gear ({results.sport_products.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {results.sport_products.map((prod) => (
                      <Link
                        key={prod.id}
                        to="/sport-advisor"
                        onClick={() => setSearchOpen(false)}
                        className="fh-card p-3 block"
                      >
                        <p className="font-semibold text-sm text-[var(--fh-text)]">{prod.name}</p>
                        <p className="text-xs text-[var(--fh-muted)]">
                          Repairability {prod.repairability_score}/10
                        </p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {results.innovations.length === 0 &&
                results.exhibitions.length === 0 &&
                results.knowledge_articles.length === 0 &&
                results.sport_products.length === 0 &&
                roomMatches.length === 0 && (
                  <p className="text-sm text-[var(--fh-muted)] text-center py-4">
                    No matching museum entries found for &ldquo;{results.query}&rdquo;.
                  </p>
                )}
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--fh-border-subtle)] flex items-center justify-between text-[11px] font-mono text-[var(--fh-muted)]">
          <span>Tip: Press Ctrl+K / Cmd+K anytime</span>
          <Link
            to="/constellation"
            onClick={() => setSearchOpen(false)}
            className="text-[var(--fh-cyan)] hover:underline"
          >
            Explore Knowledge Constellation →
          </Link>
        </div>
      </div>
    </div>
  )
}
