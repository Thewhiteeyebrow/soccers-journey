# Rules for anyone editing this repo (people and AI assistants)

Read README.md first. It holds the deploy steps, the standing rules and the rollback points.

## Before you finish any change

Run `npm run check`. It runs the linter, the file-size flag, the format check and the tests. A failure means the change is not done.

## Six code rules

1. One job per file. New page logic goes in its own script file and new styles in a stylesheet, not inside the page.
2. Shared logic lives once. Passport signing, the server address and the page helpers live in `assets/journey/shared.js`. Never paste them into a page. Code that touches security or money is shared the second time it appears; everything else the third time.
3. Readable over clever. One statement per line in new code. No hand-compressed lines.
4. 350 lines is a flag, not a limit. A file over it needs a reason in `scripts/size-flag.js`.
5. Machines run the checks. Add a test in `test/` for any logic you add or fix.
6. These rules live here. If a rule changes, change this file in the same commit.

## Do not edit generated files

`es/`, `fr/`, `pt/`, `assets/journey/sharepost.*.js`, the museum decade and exhibit folders, `films/*/index.html`, `sitemap.xml` and `robots.txt` are written by `node build.js`, `node films.js` and `python3 i18n/build_lang.py`. Change the source and rebuild.

## Deploys

Nothing merges to `main` without Jeremiah's word "deploy". Work on a branch and use the Vercel preview.
