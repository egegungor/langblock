cat << 'EOF' > readme.txt
=== LangBlock ===
Contributors: egegungor
Tags: language switcher, gutenberg, fse, multilingual, navigation
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPL-2.0-or-later
License URI: [https://www.gnu.org/licenses/gpl-2.0.html](https://www.gnu.org/licenses/gpl-2.0.html)

FSE-native, fully editable language switcher block with dropdown, button & inline modes, local SVG flags, and optional Polylang sync.

== Description ==

**LangBlock** is a lightweight, fully editable language switcher block built natively for WordPress Full Site Editing (FSE) and modern block themes. Insert it directly inside the core **Navigation** block or any **Header / Row / Group** container without fragile shortcodes, line-wrapping glitches, or external font requests.

= Key Features =

* **Dual Data Source (Manual Links or Polylang):** Works completely standalone with custom target URLs (subfolders, subdomains, or external sites) or syncs automatically with **Polylang** (`pll_the_languages`) to resolve page-level translations dynamically.
* **Per-Device Display Modes (`D | T | M`):** Switch independently across Desktop (`1025px+`), Tablet (`768px–1024px`), and Mobile (`0–767px`) between **Dropdown Menu**, **Single Target Button**, and **Inline Side-by-Side List**—ideal for showing a dropdown on desktop headers and a clean single switch button on mobile.
* **Hide Active Language Option:** Automatically omit the active language from dropdowns/lists, or turn a 2-language site into a single one-click switch button.
* **Direct `core/navigation` & Flex Header Integration:** Strict `white-space: nowrap` and `flex-shrink: 0` protection prevents language labels (such as "English") from splitting across lines in tight FSE flex rows, while expanding safely inline inside mobile navigation drawers.
* **Zero External Fonts — Full WP Font Library Control:** Inherits your active header/navigation typography out of the box, with full overrides for `theme.json` & WordPress Font Library families, size, weight, style, line-height, letter-spacing, and letter case.
* **Fully Editable Button & Dropdown Styling:** Customize Normal, Hover, and Active colors, paddings, borders, border-radius, shadows, chevron icon size/stroke, and dropdown offset/alignment using an override-only architecture that respects theme styles until customized.
* **62 Bundled Local SVG Flags (`4:3` & `1:1`):** Ships with crisp, retina-ready local SVG flags (`Rounded`, `Sharp Rectangle`, `Circle`, or `Square`), optional globe trigger icon, or custom Media Library icons—making zero external CDN requests.
* **Conditional Frontend JavaScript:** Enqueues `0 KB` of JavaScript when using Single Button or Inline List modes, loading a tiny (~2 KB) accessible keyboard-navigable controller strictly when Dropdown mode is active.

LangBlock is an independent plugin and is not affiliated with or endorsed by Polylang.

= Third-Party Assets =

* **flag-icons** ([https://github.com/lipis/flag-icons](https://github.com/lipis/flag-icons)) — Bundled local SVG flag graphics licensed under the MIT License (GPL-compatible).

= Source Code & Development =

Full uncompiled ESNext/JSX and SCSS source files (`src/`), PHP includes (`includes/`), flag sync script (`bin/sync-flags.js`), and `@wordpress/scripts` build configuration (`package.json` and `webpack.config.js`) are publicly available on GitHub:
[https://github.com/egegungor/langblock](https://github.com/egegungor/langblock)

To build production assets from source:

1. Clone the repository and run `npm install` (automatically syncs local SVG flags into `assets/flags/`).
2. Run `npm start` for local development in watch mode.
3. Run `npm run build` to compile production JavaScript, CSS, and asset manifest files into `build/`.
4. Run `npm run package` to build and generate a clean, installable `langblock.zip` archive.

== Installation ==

1. Upload `langblock.zip` via **Plugins > Add New Plugin > Upload Plugin** in WordPress, or extract the `langblock` folder to `/wp-content/plugins/`.
2. Activate **LangBlock** through the **Plugins** menu.
3. Open the Site Editor (**Appearance > Editor**) or Block Editor and insert **LangBlock Language Switcher** directly inside your Header, Row, or Navigation block.
4. Choose **Manual Links** or **Polylang (Automatic Sync)** in the block sidebar and customize responsive modes, flags, typography, and colors.

== Frequently Asked Questions ==

= Does LangBlock require Polylang to work? =
No. In **Manual Links** mode, LangBlock works 100% standalone without any multilingual plugin installed. When Polylang (Free or Pro) is active, you can switch the Data Source to **Polylang (Automatic Sync)** for automatic page-to-page translation URLs.

= Can I insert LangBlock directly inside the WordPress Navigation block? =
Yes. LangBlock registers itself as an allowed child block of `core/navigation` while also working standalone inside any `Group`, `Row`, or `Header` template part.

= Does it load external fonts or flag CDNs? =
Never. Typography reads directly from your site's `theme.json` and WordPress Font Library, and all SVG flags are bundled locally inside the plugin.

== Changelog ==

= 1.0.0 =
* Initial release featuring Manual Links & Polylang data sources, per-device Dropdown / Single Button / Inline List switching, `core/navigation` integration, WP Font Library typography, and 62 bundled local SVG flags.
EOF