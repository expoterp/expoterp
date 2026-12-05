# EverAble brand guide

![Brand board](everable-brand-board.png)

## Logo files

| File | Use |
|---|---|
| `everable-logo.svg` / `.png` | Default, on white or light backgrounds |
| `everable-logo-white.svg` / `.png` | On teal or dark backgrounds |
| `everable-logo-black.svg` | One-colour printing (stamps, fax, newspaper) |
| `everable-logo-tagline.svg` / `.png` | Website hero, slides, posters |
| `everable-icon.svg`, `-192.png`, `-512.png` | App icon, favicon, social media profile picture |

The SVG files contain text converted to outlines, so they display the same everywhere without fonts installed. To regenerate them: `python3 scripts/brand/make_logos.py <path-to-Inter-fonts> docs/brand` (needs `pip install fonttools`).

**The mark:** a rounded "E" with three bars, like steps, and a gold dot. The dot stands for the spark of experience that stays on.

**Wordmark:** "Ever" in deep teal and "Able" in teal (gold on dark backgrounds), so "Able" is emphasized.

**Clear space:** leave at least the height of the gold dot ×2 around the logo. **Minimum size:** 24px for the icon, 120px wide for the full logo.

**Don't:** stretch the logo, change its colours, add shadows, put it on busy photos, or rewrite the wordmark in another font.

## Colours

| Name | Hex | Use | Contrast on white |
|---|---|---|---|
| Teal | `#0b5d5b` | Primary, buttons, links | 7.7:1 (passes WCAG AAA for text) |
| Deep teal | `#073f3e` | Headings, wordmark | 11.7:1 |
| Gold | `#f2b705` | Accents, featured jobs, highlights. **Never for text on white** | 1.8:1 (decoration only) |
| Ink | `#1d2433` | Body text | 15.5:1 |
| Warm white | `#fbfaf7` | Page backgrounds | n/a |

The contrast ratios were computed with the WCAG 2 formula for these hex values.

## Type

- **Inter / Inter Display** (SIL Open Font License: free, including commercial use). Bold for headings, Regular for text.
- **Arabic:** Noto Naskh Arabic or Noto Kufi Arabic (SIL OFL).
- On the website, body text is at least 18px. Our audience reads better with larger text.

**An Arabic wordmark is not yet designed.** A direct transliteration (إيفر إيبل) reads awkwardly, so ask an Arabic-speaking designer for a version, or keep the Latin wordmark, as many regional brands do.

## Voice

- Respectful, confident and warm. We talk to experienced professionals as peers.
- Lead with ability, never with age. Say "experienced professionals", not "the elderly" or "seniors".
- Short sentences and plain words in all three languages.

## Using the brand kit in Canva

1. In Canva, open **Brand** (or Brand Kit), then upload the PNG/SVG logos from this folder.
2. Add the five colours by hex code.
3. Set fonts: Inter is in Canva's font library (verify it is available on your plan).

Canva's Brand Kit feature may require a paid plan (verify). Without it, upload the logos as normal images and save the colours in your own design.
