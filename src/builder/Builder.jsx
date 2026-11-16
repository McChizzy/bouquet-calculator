import { useMemo, useState } from 'react'
import { pricingCatalog } from '../data/pricing'
import { resolveUnitPrice, formatCurrency } from '../lib/pricing'
import { stemCategories, unmatchedCategories, wraps, PLACEHOLDER_WRAP_FEE } from '../builder-data/ingredients'

const { cities } = pricingCatalog

// Fixed pivot point (fraction of the preview container) where every stem's
// own `stemBase` anchor gets aligned to, then fanned out by rotation. This
// is the "Classic" wrapped-teardrop shape — the one shape your existing
// catalog photos already use.
const PIVOT = { x: 0.5, y: 0.8 }
const STEM_DISPLAY_WIDTH = 130
const MAX_FAN_SPREAD_DEG = 55

function PreviewStem({ stem, index, total, wobbleSeed }) {
  const aspect = stem.height / stem.width
  const width = STEM_DISPLAY_WIDTH
  const height = width * aspect

  const t = total <= 1 ? 0.5 : index / (total - 1)
  const angle = (t - 0.5) * 2 * MAX_FAN_SPREAD_DEG
  // Small deterministic jitter per instance so repeated stems of the same
  // type don't render perfectly stacked.
  const jitter = ((wobbleSeed * 37) % 10) - 5

  const pivotXpx = `calc(${PIVOT.x * 100}% + ${jitter}px)`
  const pivotYpx = `${PIVOT.y * 100}%`
  const left = `calc(${pivotXpx} - ${stem.stemBase[0] * width}px)`
  const top = `calc(${pivotYpx} - ${stem.stemBase[1] * height}px)`

  return (
    <img
      src={stem.image}
      alt={stem.label}
      style={{
        position: 'absolute',
        left,
        top,
        width,
        height,
        transformOrigin: `${stem.stemBase[0] * 100}% ${stem.stemBase[1] * 100}%`,
        transform: `rotate(${angle}deg)`,
        zIndex: 10 + index,
      }}
    />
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

  const priceSummary = useMemo(() => {
    let stemsTotal = 0
    for (const [stemId, count] of Object.entries(stemCounts)) {
      const found = stemLookup(stemId)
      if (!found) continue
      const { unitPrice } = resolveUnitPrice({ item: found.priceItem, city })
      stemsTotal += unitPrice * count
    }
    const wrapFee = PLACEHOLDER_WRAP_FEE
    return { stemsTotal, wrapFee, total: stemsTotal + wrapFee }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stemCounts, city])

  return (
    <div className="builder-page">
      <header className="builder-header">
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

      <section className="builder-preview-card">
        <div className="builder-preview-canvas">
          <img src={wrap.image} alt={wrap.label} className="builder-wrap-image" />
          {placedStems.map((p, i) => (
            <PreviewStem
              key={p.instanceKey}
              stem={p.stem}
              index={i}
              total={totalStemCount}
              wobbleSeed={i}
            />
          ))}
        </div>
      </section>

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

      {unmatchedCategories.length > 0 && (
        <details className="builder-unmatched">
          <summary>{unmatchedCategories.length} flower types in the asset pack have no price yet (click to see)</summary>
          <p className="muted small">{unmatchedCategories.join(', ')}</p>
        </details>
      )}

      <footer className="builder-footer">
        <span>{totalStemCount} {totalStemCount === 1 ? 'stem' : 'stems'}</span>
        <strong>{formatCurrency(priceSummary.total)}</strong>
      </footer>
    </div>
  )
}
