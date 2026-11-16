import catalog from './catalog.json'
import assetManifest from './assets.json'
import { customFlowerPrices } from '../data/sources/customFlowerPrices'

// Maps the asset pack's category names to the existing retail price-list item
// names (src/data/sources/customFlowerPrices.js) so the builder reuses the
// same prices the operator calculator already uses — nothing new is invented
// here. Categories with no entry on the right are catalog items the asset
// pack includes but the price list doesn't have yet; they're left out of the
// builder for now rather than guessing a price. See `unmatchedCategories`
// below.
const CATEGORY_TO_PRICE_ITEM_NAME = {
  Roses: 'Rose',
  'Spray Roses': 'Spray Rose',
  Gypsophila: 'Gypsophila',
  Carnations: 'Carnation',
  Chrysanthemums: 'Chrysanthemum',
  'Oriental Lilies': 'Lily',
  Eucalyptus: 'Eucalyptus',
  Ruscus: 'Ruscus',
  Hypericum: 'Hypericum',
  Hydrangeas: 'Hydrangea',
  Solidago: 'Solidago',
  Alstroemeria: 'Alstroemeria',
  Veronica: 'Veronica',
  Gerbera: 'Gerbera',
  Sunflower: 'Sunflower',
  Limonium: 'Limonium',
  Lisianthus: 'Lisianthus',
}

// Categories we deliberately don't offer — not a missing price, we just
// don't carry stock of these (confirmed 2026-11-15). Kept separate from
// `unmatchedCategories` so the in-page note doesn't imply "coming soon".
const EXCLUDED_CATEGORIES = new Set(['Asiatic Lilies'])

// Specific color variants within an otherwise-offered category that we
// don't carry. oriental-lily-bicolor: only white/pink Oriental lilies are
// actually stocked.
const EXCLUDED_STEM_IDS = new Set(['oriental-lily-bicolor'])

const priceItemsByName = new Map(customFlowerPrices.map((item) => [item.name, item]))
const assetsById = new Map(assetManifest.map((asset) => [asset.id, asset]))

function buildStemCategories() {
  const categories = []
  const unmatchedCategories = []

  for (const category of catalog) {
    if (EXCLUDED_CATEGORIES.has(category.name)) continue

    const priceItemName = CATEGORY_TO_PRICE_ITEM_NAME[category.name]
    const priceItem = priceItemName ? priceItemsByName.get(priceItemName) : undefined

    if (!priceItem) {
      unmatchedCategories.push(category.name)
      continue
    }

    const stems = category.stemAssets
      .filter((assetId) => !EXCLUDED_STEM_IDS.has(assetId))
      .map((assetId) => assetsById.get(assetId))
      .filter(Boolean)
      .map((asset) => ({
        id: asset.id,
        label: asset.label,
        color: asset.color,
        image: `/bouquet-builder/${asset.file}`,
        width: asset.width,
        height: asset.height,
        stemBase: asset.stemBase,
      }))

    if (stems.length === 0) continue

    categories.push({
      name: category.name,
      priceItem,
      stems,
    })
  }

  return { categories, unmatchedCategories }
}

export const { categories: stemCategories, unmatchedCategories } = buildStemCategories()

// The wrap image itself only occupies this fraction of the canvas, centered
// (see .builder-wrap-image in builder.css) — the rest is headroom so the
// whole composition can scale up as stems are added without overflowing the
// frame. `bloomZone` values below are eyeballed as a fraction of the WRAP
// ITSELF (as if it filled the canvas), then remapped to real canvas
// fractions here, so the eyeballing doesn't have to account for the margin.
const WRAP_DISPLAY_SCALE = 0.78

function toCanvasBloomZone({ cx, cy, rx, ry }) {
  return {
    cx: 0.5 + (cx - 0.5) * WRAP_DISPLAY_SCALE,
    cy: 0.5 + (cy - 0.5) * WRAP_DISPLAY_SCALE,
    rx: rx * WRAP_DISPLAY_SCALE,
    ry: ry * WRAP_DISPLAY_SCALE,
  }
}

// `bloomZone` is the open paper "pocket" each wrap's flowers should scatter
// within — eyeballed per wrap image, not the same for all of them since the
// fold heights differ. cx/cy is the zone center, rx/ry the half-width/height,
// all as a fraction of the wrap image (see toCanvasBloomZone above).
export const wraps = [
  {
    id: 'wrap-regular',
    label: 'Classic paper wrap',
    image: '/bouquet-builder/wraps/wrap-regular.png',
    bloomZone: toCanvasBloomZone({ cx: 0.5, cy: 0.33, rx: 0.24, ry: 0.13 }),
  },
  {
    id: 'wrap-pearl-concept',
    label: 'Pearl trim tulle',
    image: '/bouquet-builder/wraps/wrap-pearl-concept.png',
    bloomZone: toCanvasBloomZone({ cx: 0.5, cy: 0.3, rx: 0.3, ry: 0.16 }),
  },
  {
    id: 'wrap-pink-gold-trim',
    label: 'Pink & gold trim',
    image: '/bouquet-builder/wraps/wrap-pink-gold-trim.png',
    bloomZone: toCanvasBloomZone({ cx: 0.5, cy: 0.4, rx: 0.24, ry: 0.13 }),
  },
  {
    id: 'wrap-black-white-trim',
    label: 'Black & white trim',
    image: '/bouquet-builder/wraps/wrap-black-white-trim.png',
    bloomZone: toCanvasBloomZone({ cx: 0.5, cy: 0.35, rx: 0.26, ry: 0.14 }),
  },
  {
    id: 'wrap-barbie-deluxe',
    label: 'Barbie deluxe',
    image: '/bouquet-builder/wraps/wrap-barbie-deluxe.png',
    bloomZone: toCanvasBloomZone({ cx: 0.48, cy: 0.35, rx: 0.27, ry: 0.14 }),
  },
]

// No per-wrap pricing exists yet — every wrap uses this flat placeholder fee
// until real wrap prices are supplied. Surfaced in the UI, not hidden.
export const PLACEHOLDER_WRAP_FEE = 3000
