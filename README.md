# mavn: HQ prototype

Interactive prototype of **mavn**, an AI marketing team led by Luna, your fractional CMO, with a creator marketplace. The demo brand is Nile Roast Coffee.

It's a static site: plain HTML, CSS and JavaScript, with no build step and no server code.

## Run it locally

Open a terminal in this folder and run:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` by double-clicking won't work, because the browser blocks the 3D textures when a page is opened straight from a file.

## Put it online

**GitHub Pages**
1. Create a new repository and upload everything in this folder (keep `index.html` at the top level).
2. Go to Settings → Pages → Build and deployment, and set Source to "Deploy from a branch", branch `main`, folder `/ (root)`.
3. After a minute, the site is at `https://<your-username>.github.io/<repo-name>/`.

**Vercel**
Import the repository, choose "Other" as the framework preset, and leave the build command empty.

## Open a screen directly

| URL | Opens |
|---|---|
| `?screen=market&agent=malik&tab=discover` | Creator marketplace |
| `?screen=market&agent=malik&tab=deals` | Deal pipeline |
| `?screen=market&agent=malik&tab=discover&creator=omar` | A creator profile |
| `?screen=chat&agent=luna` | Chat with Luna |
| `?screen=profile&agent=nadia` | An agent profile |
| `?screen=ws&agent=priya&tab=calendar` | An agent workspace |
| `?screen=page&agent=context` | Context (also `setup`, `assets`, `activity`) |
| `?screen=page&agent=setup&tab=workflows` | A specific tab of a page |

Dark and light themes are switched from the profile menu (top right), and the choice is remembered in the browser.

## What's inside

- `index.html`: the page and the HQ screen template
- `assets/`: styles, characters and other images
- `js/app.js`: the HQ screen's logic and demo data
- `js/runtime.js`: a small renderer for the template (state, `{{values}}`, conditions and lists)
- `js/three.min.js`, `js/morphdom.min.js`: third-party libraries (see `js/THIRD_PARTY.md`)
- `design-source/`: the original design-canvas files, for reference only. They load images from the design tool, so they don't run on their own.

All replies, numbers and creators are demo content. Nothing connects to real accounts or spends money.
