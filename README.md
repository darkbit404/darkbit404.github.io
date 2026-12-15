# Pratyush Kumar Singh · Portfolio

Personal portfolio of **Pratyush Kumar Singh**, a computer vision engineer at IIT Bombay working on drone detection for a DRDO anti-swarm interceptor.

**Live site:** https://darkbit404.github.io

The site looks like a tactical game menu and is built with plain HTML, CSS and JavaScript. It has no framework, no build step and no dependencies.

## Features

- **Loading screen** with a progress bar and tips. It shows once per browser session.
- **Live camera feed** (hero). Drones fly across the frame while a detector tracks them. Drag the divider to compare the raw feed with the detector output, or click a drone to lock on. A mini radar and an event feed run alongside.
- **Terminal.** You can browse the site as a folder of files with `ls`, `cd`, `cat`, `open`, `tree`, `grep` and `help`. Tab completes names and the arrow keys recall earlier commands.
- **Animated project previews.** These are a CCTV loitering alert, an MRI tumor scan with federated clients, and a Siamese face-verification match.
- **Background radar sweep** over a tactical grid, with a *Pause animation* button.
- Scroll reveals, counting figures, scroll-spy navigation, a back-to-top button and a copy-email button.
- **Accessible.** The site works with the keyboard, respects `prefers-reduced-motion` by showing still frames and no loader, and keeps all its content readable without JavaScript.

## Files

| File | What it is |
|---|---|
| `index.html` | All page content and structure |
| `style.css` | Theme, layout and animations |
| `app.js` | Loader, live feed, terminal, reveals and other interactions |
| `favicon.svg` | Site icon |
| `resume.pdf` | Downloadable resume |
| `CONTEXT.md` | Notes for anyone (or any AI assistant) editing the project |

## Run locally

Opening `index.html` directly in a browser works. For a setup closer to the live site, serve the folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

In VS Code you can also use the **Live Server** extension: right-click `index.html` and choose **Open with Live Server**.

## Deploy

The site is hosted on **GitHub Pages** from the `main` branch, root folder. Pushing to `main` redeploys it in about a minute.

## Credits

Fonts are [Teko](https://fonts.google.com/specimen/Teko) and [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch) from Google Fonts. All graphics are hand-written inline SVG.

© 2026 Pratyush Kumar Singh
