cat << 'EOF' > README.md
# LangBlock – FSE Language Switcher for WordPress

Lightweight, FSE-native, and fully editable Gutenberg language switcher block for WordPress. Designed to sit cleanly inside `core/navigation` or any FSE Header / Row container with zero line-wrapping glitches, zero external font/CDN requests, local SVG flags, and optional Polylang synchronization.

* **Repository:** [https://github.com/egegungor/langblock](https://github.com/egegungor/langblock)
* **Author:** [Ege Güngör](https://github.com/egegungor)
* **Version:** 1.0.0
* **License:** GPL-2.0-or-later
* **Requires WordPress:** 6.5+ (Tested up to 7.2) | **Requires PHP:** 7.4+

## Highlights

| Capability | Details |
| :--- | :--- |
| **Dual Source Engine** | Works **100% standalone** via Manual Links (subfolders, subdomains, custom URLs) or syncs dynamically with **Polylang** (`pll_the_languages` raw API + Site Editor REST preview). |
| **Responsive `D \| T \| M` Modes** | Switch independently per breakpoint (`Desktop 1025px+`, `Tablet 768–1024px`, `Mobile 0–767px`) between **Dropdown Menu**, **Single Target Button**, and **Inline List**. |
| **FSE Header & Navigation Ready** | Inserts directly inside `core/navigation` or Header flex rows with strict `white-space: nowrap; flex-shrink: 0` protection and inline mobile drawer expansion. |
| **WP Font Library Typography** | Zero external font calls. Inherits active header typography by default or overrides with installed `theme.json` & WP Font Library tokens, weights, and spacing. |
| **Full Visual Styling** | Override-only Normal / Hover / Active colors, borders, radius, paddings, shadows, chevron stroke/size, and dropdown box alignment & offset. |
| **Local Retina SVG Flags** | Ships 62 curated `4:3` and `1:1` SVG country flags locally (`Rounded`, `Sharp`, `Circle`, `Square`), globe icon mode, or custom Media Library uploads. |
| **Conditional Frontend JS** | `0 KB` JS for Single Button and Inline List modes; `~2 KB` accessible keyboard-navigable controller loaded strictly when Dropdown mode is enabled. |

## Development & Packaging

Install dependencies (automatically syncs local SVG flags into `assets/flags/`):

    npm install

Start local development in watch mode:

    npm start

Compile production assets into `build/`:

    npm run build

Generate a clean, installable WordPress plugin archive (`langblock.zip`):

    npm run package

## Third-Party Credits & License

* Released under the [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html) license.
* Bundled local SVG flag icons are sourced from [flag-icons](https://github.com/lipis/flag-icons) under the MIT License.
* LangBlock is an independent project and is not affiliated with or endorsed by Polylang.
EOF