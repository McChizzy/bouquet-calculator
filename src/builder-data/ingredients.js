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
  'Asiatic Lilies': 'Lily',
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

const priceItemsByName = new Map(customFlowerPrices.map((item) => [item.name, item]))
const assetsById = new Map(assetManifest.map((asset) => [asset.id, asset]))

function buildStemCategories() {
  const categories = []
  const unmatchedCategories = []

  for (const category of catalog) {
    const priceItemName = CATEGORY_TO_PRICE_ITEM_NAME[category.name]
    const priceItem = priceItemName ? priceItemsByName.get(priceItemName) : undefined

    if (!priceItem) {
      unmatchedCategories.push(category.name)
      continue
    }

    const stems = category.stemAssets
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

export const wraps = [
  { id: 'wrap-regular', label: 'Classic paper wrap', image: '/bouquet-builder/wraps/wrap-regular.png' },
  { id: 'wrap-pearl-concept', label: 'Pearl trim tulle', image: '/bouquet-builder/wraps/wrap-pearl-concept.png' },
  { id: 'wrap-pink-gold-trim', label: 'Pink & gold trim', image: '/bouquet-builder/wraps/wrap-pink-gold-trim.png' },
  { id: 'wrap-black-white-trim', label: 'Black & white trim', image: '/bouquet-builder/wraps/wrap-black-white-trim.png' },
  { id: 'wrap-barbie-deluxe', label: 'Barbie deluxe', image: '/bouquet-builder/wraps/wrap-barbie-deluxe.png' },
]

// No per-wrap pricing exists yet — every wrap uses this flat placeholder fee
// until real wrap prices are supplied. Surfaced in the UI, not hidden.
export const PLACEHOLDER_WRAP_FEE = 3000
