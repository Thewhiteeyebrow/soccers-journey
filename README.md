# Soccer's Journey: The Five Functions

Static site for soccersjourney.com. One page, no build step.

- `index.html` is the whole map (content lives in the data block at the top of the script).
- `og.jpg` is the link preview image, `icon.png` the home-screen icon.

Deploys to Vercel automatically on push to `main`.

Live at https://soccersjourney.com

## Translated editions (/es/, /pt/, /fr/)

Spanish pages are built from the English pages plus a translation file per page:

    node build.js && python3 i18n/build_lang.py

- `i18n/pages.json` lists the pages that have a Spanish copy. A page not listed there keeps its English address in Spanish menus.
- `i18n/es/common.json` holds shared words (menu, footer, the Five Functions) and the scripts that need Spanish copies. `i18n/es/<page>.json` holds each page's words (`text`) and the lines inside its scripts (`js`).
- The builder stops with a list if any visible English is left on a Spanish page, so a change to an English page shows up as a missing translation.
- It also adds the English/Español switch and the hreflang tags to the English pages, and the Spanish addresses to sitemap.xml.
- Never edit files under `es/` by hand; they are overwritten.

## Shared code and tests

`assets/journey/shared.js` holds the code every signing page needs: the server address, the passport signing code, and the small page helpers (`$`, `esc`, `sha`). The forum, moderation, ratings and admin pages load it before their own script. Change signing there and nowhere else; do not paste it back into a page.

`npm run check` runs everything: the linter, the file-size flag, the format check and the tests (`npm test` runs the tests alone). GitHub runs it on every push. The rules for editing this repo are in AGENTS.md. The tests in `test/` prove that both kinds of passport sign correctly, that the shared code signs exactly as the code it replaced, and that no page redefines a shared name. Run it before every deploy. The `test/` folder is not deployed.

## The Player Map's files (since the December 31 split)

`player-map.html` is now markup only, about 195 lines. The script and styles that used to sit inside it live in `src/player-map/js/` (17 files, by job: content, engine, avatar, journey, traffic, season check-in, phone renderer, passport, decisions and so on) and `src/player-map/css/` (21 files). `npm run build:map` joins them, unchanged and in file-name order, into `assets/journey/player-map.js` and `assets/journey/player-map.css`, which the page loads. The `src/` folder is not deployed.

At the split, the built script was byte-for-byte the text the page ran before, and the built stylesheet byte-for-byte the old style block. One thing differs: the five script blocks now run as one script, so nothing can run in between them.
