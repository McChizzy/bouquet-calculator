# Bloomfields bouquet builder colors

The starting palette follows the Bloomfields archive. It includes red and burgundy, white and ivory, blush and pink, peach and orange, yellow, blue, lavender and purple, green, and cream and pink bicolor. Variants apply this palette to flower types where those colors make sense in floristry. The generated previews represent visual options. Live stock and supplier availability can be managed separately.

`catalog.json` uses the 31 item names from the supplied note. Each entry points to its available image IDs in `assets.json`. The manifest gives each stem a color and an approximate normalized `stemBase` so the builder can place and rotate one image per selected stem. Wraps remain separate transparent images. A foreground mask or separate layers can place stems behind the wrap lip.

Original Bloomfields photos informed the initial pack. Newly generated color variants use the archive palette and horticultural references, which are identified in the manifest. `generation-prompts.json` records the prompts used with the built-in image generator.
