import { useMemo, useState } from 'react'
import { pricingCatalog } from '../data/pricing'
import { resolveUnitPrice, formatCurrency } from '../lib/pricing'
import { stemCategories, unmatchedCategories, wraps, PLACEHOLDER_WRAP_FEE } from '../builder-data/ingredients'

const { cities } = pricingCatalog

const STEM_DISPLAY_WIDTH = 110
const GOLDEN_ANGLE_DEG = 137.50776
// All these stem cutouts are "2:3 portrait, isolated upright flower, head at
// top" (see builder-data/generation-prompts.json) — this is where the bloom
// sits within that frame, used as the point we land inside each wrap's
// bloomZone, rather than the stem's cut-end (`stemBase`), which is what was
// bunching everything up at the tie point before.
const HEAD_Y_FRACTION = 0.14
// A real finished bouquet shows mostly bloom, with stems trimmed short and
// tucked into the wrap — these source photos are full-length stems, so we
// crop each one down to its top portion (head + a short visible stem) and
// hide the rest, instead of shrinking the whole photo (which would shrink
// the bloom too).
const STEM_VISIBLE_FRACTION = 0.4

// Deterministic jitter so repeat instances of the same stem don't render
// perfectly identical, without needing real randomness (keeps re-renders stable).
function seededJitter(seed, scale) {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return ((x - Math.floor(x)) * 2 - 1) * scale
}

function PreviewStem({ stem, index, total, bloomZone }) {
  const aspect = stem.height / stem.width
  const width = STEM_DISPLAY_WIDTH
  const height = width * aspect

  // Vogel/sunflower spiral: starts at the zone center and spirals outward as
  // more stems are added, instead of a flat side-to-side fan. This is what
  // makes the cluster fill the wrap's mouth and reshape itself with count.
  const radiusFraction = total <= 1 ? 0 : Math.sqrt((index + 0.5) / total)
  const angle = index * GOLDEN_ANGLE_DEG

  const jitterX = seededJitter(index + 1, 0.025)
  const jitterY = seededJitter(index + 7, 0.02)

  const headXFraction = bloomZone.cx + bloomZone.rx * radiusFraction * Math.cos((angle * Math.PI) / 180) + jitterX
  const headYFraction = bloomZone.cy + bloomZone.ry * radiusFraction * Math.sin((angle * Math.PI) / 180) + jitterY

  const headXOnStem = stem.stemBase[0]
  const rotation = seededJitter(index + 3, 10)

  const left = `calc(${headXFraction * 100}% - ${headXOnStem * width}px)`
  const top = `calc(${headYFraction * 100}% - ${HEAD_Y_FRACTION * height}px)`

  // Stems nearer the center of the cluster render in front, like a real
  // hand-tied bouquet where the center blooms sit proud of the outer ring.
  const zIndex = 10 + Math.round((1 - radiusFraction) * 40)
  const visibleHeight = height * STEM_VISIBLE_FRACTION

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width,
        height: visibleHeight,
        overflow: 'hidden',
        transformOrigin: `${headXOnStem * 100}% ${(HEAD_Y_FRACTION / STEM_VISIBLE_FRACTION) * 100}%`,
        transform: `rotate(${rotation}deg)`,
        zIndex,
      }}
    >
      <img src={stem.image} alt={stem.label} style={{ width, height, display: 'block' }} />
    </div>
  )
}

export function Builder() {
  const [city, setCity] = useState(cities[0]?.id ?? 'lagos')
  const [activeCategory, setActiveCategory] = useState(stemCategories[0]?.name ?? '')
  const [stemCounts, setStemCounts] = useState({}) // stemId -> qty
  const [wrapId, setWrapId] = useState(wraps[0]?.id)

  const category = stemCategories.find((c) => c.name === activeCategory) ?? stemCategories[0]
  const wrap = wraps.find((w) => w.id === wrapId) ?? wraps[0]

  function stemLookup(stemId) {
    for (const cat of stemCategories) {
      const stem = cat.stems.find((s) => s.id === stemId)
      if (stem) return { stem, priceItem: cat.priceItem }
    }
    return null
  }

  function updateCount(stemId, delta) {
    setStemCounts((prev) => {
      const next = { ...prev }
      const nextCount = Math.max(0, (prev[stemId] ?? 0) + delta)
      if (nextCount === 0) delete next[stemId]
      else next[stemId] = nextCount
      return next
    })
  }

  const placedStems = useMemo(() => {
    const placed = []
    for (const [stemId, count] of Object.entries(stemCounts)) {
      const found = stemLookup(stemId)
      if (!found) continue
      for (let i = 0; i < count; i += 1) {
        placed.push({ ...found, instanceKey: `${stemId}-${i}` })
      }
    }
    return placed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stemCounts])

  const totalStemCount = placedStems.length
  // A real bouquet physically gets bigger as you add stems — the wrap has
  // to open wider to hold them. Scaling the whole composition (wrap +
  // flowers together) keeps that illusion instead of cramming more flowers
  // into a fixed-size wrap, which is what caused new additions to just
  // cover up earlier ones.
  // The wrap image itself only fills 78% of the canvas at rest (see
  // WRAP_DISPLAY_SCALE in builder-data/ingredients.js) specifically so this
  // can grow into real headroom — the 1.25 cap keeps the composition from
  // reaching past ~97% of the frame even at a large stem count, instead of
  // overflowing it like the previous 1.5 cap did.
  const compositionScale = Math.min(1.25, Math.max(0.85, 0.85 + totalStemCount * 0.011))

  const priceSummary = useMemo(() => {
    let stemsTotal = 0
    for (const [stemId, count] of Object.entries(stemCounts)) {
      const found = stemLookup(stemId)
      if (!found) continue
      const { unitPrice } = resolveUnitPrice({ item: found.priceItem, city })
      stemsTotal += unitPrice * count
    }
    // No wrap fee until there's actually a bouquet — otherwise the total
    // shows a price with nothing selected, which reads as a bug.
    const wrapFee = stemsTotal > 0 ? PLACEHOLDER_WRAP_FEE : 0
    return { stemsTotal, wrapFee, total: stemsTotal + wrapFee }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stemCounts, city])

  return (
    <div className="builder-page">
      <header className="builder-header">
        <a href="/index.html" className="muted small">← Back to calculator</a>
        <h1>Build your bouquet</h1>
        <p className="muted">Sample estimate — Bloomfield Flowers, test page.</p>
        <label className="builder-city-select">
          City
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </label>
      </header>

      <div className="builder-layout">
        <div className="builder-preview-column">
          <section className="builder-preview-card">
            <div className="builder-preview-canvas">
              <div className="builder-composition" style={{ transform: `scale(${compositionScale})` }}>
                <img src={wrap.image} alt={wrap.label} className="builder-wrap-image" />
                {placedStems.map((p, i) => (
                  <PreviewStem
                    key={p.instanceKey}
                    stem={p.stem}
                    index={i}
                    total={totalStemCount}
                    bloomZone={wrap.bloomZone}
                  />
                ))}
              </div>
            </div>
          </section>

          <section className="builder-wrap-section">
            <h2>Wrapping</h2>
            <div className="builder-wrap-grid">
              {wraps.map((w) => (
                <button
                  key={w.id}
                  className={`builder-wrap-option ${w.id === wrapId ? 'active' : ''}`}
                  onClick={() => setWrapId(w.id)}
                >
                  <img src={w.image} alt={w.label} />
                  <span>{w.label}</span>
                </button>
              ))}
            </div>
            <p className="muted small">
              Wrap pricing isn't set yet — every wrap uses a placeholder {formatCurrency(PLACEHOLDER_WRAP_FEE)} fee until real prices are supplied.
            </p>
          </section>
        </div>

        <div className="builder-picker-column">
          <nav className="builder-tabs">
            {stemCategories.map((c) => (
              <button
                key={c.name}
                className={c.name === activeCategory ? 'active' : ''}
                onClick={() => setActiveCategory(c.name)}
              >
                {c.name}
              </button>
            ))}
          </nav>

          <section className="builder-stem-grid">
            {category?.stems.map((stem) => {
              const { unitPrice } = resolveUnitPrice({ item: category.priceItem, city })
              const count = stemCounts[stem.id] ?? 0
              return (
                <div key={stem.id} className="builder-stem-card">
                  <img src={stem.image} alt={stem.label} />
                  <strong>{stem.label}</strong>
                  <span className="muted">{formatCurrency(unitPrice)} / stem</span>
                  <div className="builder-stepper">
                    <button onClick={() => updateCount(stem.id, -1)} disabled={count === 0}>−</button>
                    <span>{count}</span>
                    <button onClick={() => updateCount(stem.id, 1)}>+</button>
                  </div>
                </div>
              )
            })}
          </section>

          {unmatchedCategories.length > 0 && (
            <details className="builder-unmatched">
              <summary>{unmatchedCategories.length} flower types in the asset pack have no price yet (click to see)</summary>
              <p className="muted small">{unmatchedCategories.join(', ')}</p>
            </details>
          )}
        </div>
      </div>

      <footer className="builder-footer">
        <span>{totalStemCount} {totalStemCount === 1 ? 'stem' : 'stems'}</span>
        <strong>{formatCurrency(priceSummary.total)}</strong>
      </footer>
    </div>
  )
}
