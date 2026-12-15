# Kobo Tâi-gí (Pe̍h-ōe-jī / POJ)

Taiwanese Pe̍h-ōe-jī (POJ / 白話字) language pack, POJ system fonts, and virtual keyboard plugin for Kobo eReaders (firmware 4.x), adapted from [redphx/kobo-tieng-viet](https://github.com/redphx/kobo-tieng-viet).

## Features

- **Taiwanese (POJ) UI language** (`Extra: to`, `/usr/local/Kobo/translations/trans_to.qm` — uses `to` because Qt 5.15 `QLocale` does not include `nan` or `tw`)
- **POJ system font replacement**:
  - **Sans-serif** (`Rakuten Sans` / `Avenir Next`): `NunitoPOJ` from [aiongg/POJFonts](https://github.com/aiongg/POJFonts)
  - **Serif** (`Rakuten Serif` / `Georgia`): `Noto Serif` (Regular, Italic, Bold, Bold Italic)
- **POJ long-press virtual keyboard** (NickelHook plugin `libtaigipoj.so`) adding POJ tone marks & special characters (`á à â ā a̍ ă`, `o͘ ó͘ ò͘ ô͘ ō͘ o̍͘`, `ḿ m̀ m̂ m̄ m̍`, `ń ǹ n̂ n̄ n̍ ⁿ`, etc.)
- **Automatic font re-patching** after Kobo 4.x firmware updates

## Translating

All Kobo UI strings (merged from firmware 4.42–4.45) are split by Qt context under `translation/contexts/*.xml`.

1. Edit the `<translation>...</translation>` (or `<numerusform>...</numerusform>`) tags in `translation/contexts/*.xml`.
2. Preserve Qt placeholders (`%1`, `%2`, `%n`) and XML-escaped HTML tags (`&lt;b&gt;`, `&lt;br/&gt;`, etc.).
3. Check your translation progress at any time:
   ```bash
   python translation/progress.py
   ```
4. To import strings from a newer firmware `.ts` file:
   ```bash
   python translation/split-contexts.py resources/nickel-<version>-en.ts --comment <version>
   python translation/sort-contexts.py
   ```

## Fonts

Fonts in `fonts/` are licensed under the SIL Open Font License 1.1:

| Role | System Fonts Replaced | Bundled Font |
| :--- | :--- | :--- |
| **Sans-serif** | `Rakuten Sans`, `Avenir Next` | `NunitoPOJ` (`Regular` & `Bold`) |
| **Serif** | `Rakuten Serif`, `Georgia` | `Noto Serif` (`Regular`, `Italic`, `Bold`, `Bold Italic`) |
| **Monospace** *(optional)* | `Courier` (in `/mnt/onboard/fonts`) | Optional — place `mono-{regular,italic,bold,bold-italic}.ttf` in `fonts/` if desired |

## Building `dist/KoboRoot.tgz`

### Prerequisites
- [uv](https://docs.astral.sh/uv/) (Python 3.10+)
- Qt `lrelease` (from Qt 5 / `qttools5-dev-tools`), configured in `.env` as `LRELEASE=...`
- Docker (for compiling the NickelHook ARM plugin via `ghcr.io/pgaskin/nickeltc:1.0`)
- Initialize the NickelHook submodule:
  ```bash
  git submodule update --init --recursive
  ```

### Build Commands

1. **Fonts only** (no `lrelease` or Docker required):
   ```bash
   uv sync
   uv run python build-translations.py --include fonts
   ```
2. **Translations + Fonts** (requires `LRELEASE` in `.env`):
   ```bash
   uv sync
   uv run python build-translations.py
   ```
3. **Full package (NickelHook keyboard/auto-patch plugin + Translations + Fonts)**:
   ```bash
   ./build.sh
   ```
   A GitHub Actions workflow is also included at `.github/workflows/build.yml` to build `dist/KoboRoot.tgz` automatically on Ubuntu.

## Installation on Kobo

1. Connect your Kobo via USB and copy `dist/KoboRoot.tgz` into the hidden `.kobo/` directory (do not extract it).
2. Safely eject your Kobo and unplug USB. Kobo will update and reboot automatically.
3. If prompted that POJ fonts were updated, restart your Kobo once more so the new system fonts take effect.
4. Kobo will switch to `Extra: to` automatically (you can also switch manually under **More > Settings > Language and dictionaries > Extra: to**).

## Uninstalling the Plugin

1. Connect your Kobo via USB.
2. Create an empty file named `uninstall.txt` inside `.adds/taigipoj/`.
3. Safely eject and restart your Kobo.

## Credits

- Architecture, build scripts, and NickelHook keyboard hook based on [redphx/kobo-tieng-viet](https://github.com/redphx/kobo-tieng-viet)
- POJ fonts: `NunitoPOJ` by [aiongg/POJFonts](https://github.com/aiongg/POJFonts) and `Noto Serif` by [Google Noto Fonts](https://github.com/notofonts/latin-greek-cyrillic)
- [pgaskin/NickelHook](https://github.com/pgaskin/NickelHook)
