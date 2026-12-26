# Pratyush Kumar Singh · Portfolio

Personal portfolio of **Pratyush Kumar Singh**, a computer vision engineer at IIT Bombay working on drone detection for a DRDO anti-swarm interceptor.

**Live site:** https://darkbit404.github.io

The site looks like a tactical game menu and is built with plain HTML, CSS and JavaScript. It has no framework, no build step and no dependencies.

It has two pages, linked from the header (**Home**, **Blogs**, **Contact**):

- **Home** (`index.html`) is the one-page portfolio. Its section links (Terminal to Contact, and Resume) sit in a bar under the hero that sticks below the header as you scroll and highlights the section in view.
- **Blogs** (`blogs/index.html`) lists posts, newest first, with a topic filter. Each post has its own page in `blogs/`.

The header's **Contact** link scrolls to the contact footer at the end of every page.

## Features

- **Loading screen** with a progress bar and tips. It shows once per browser session, on Home only.
- **Live camera feed** (hero). Drones fly across the frame while a detector tracks them. Drag the divider to compare the raw feed with the detector output, or click a drone to lock on. A mini radar and an event feed run alongside.
- **Terminal.** You can browse the site as a folder of files with `ls`, `cd`, `cat`, `open`, `tree`, `grep` and `help`. Tab completes names and the arrow keys recall earlier commands.
- **Animated project previews.** These are a CCTV loitering alert, an MRI tumor scan with federated clients, and a Siamese face-verification match.
- **Background radar sweep** over a tactical grid, with a *Pause animation* button.
- Scroll reveals, counting figures, scroll-spy navigation, a back-to-top button and a copy-email button.
- **Accessible.** The site works with the keyboard, respects `prefers-reduced-motion` by showing still frames and no loader, and keeps all its content readable without JavaScript.

## Files

| File | What it is |
|---|---|
| `index.html` | Home: the portfolio page |
| `blogs/index.html` | Blogs: the list of posts |
| `blogs/<post-name>.html` | One page per post |
| `blogs/_template.html` | Template for a new post (not published, see below) |
| `style.css` | Theme, layout and animations for every page |
| `app.js` | Loader, live feed, terminal, reveals, blog topic filter and other interactions, for every page |
| `favicon.svg` | Site icon |
| `resume.pdf` | Downloadable resume |

## Add a blog post

1. Copy `blogs/_template.html` to `blogs/<post-name>.html`, using lowercase words joined by hyphens.
2. Fill in the title, summary, date, read time and tags. Each appears both in `<head>` and in the page.
3. Write the article inside `<div class="prose">`. The template shows every style (headings, lists, code, quotes, images). Put images in `blogs/images/<post-name>/`.
4. In `blogs/index.html`, copy the commented example card to the top of the list and fill it in. The "first posts coming soon" panel hides itself once there is a card, and the topic filter is built from the cards' tags.
5. Link the post's Previous and Next to its neighbours, and update theirs to point back.

GitHub Pages builds the site with Jekyll, which skips files whose names start with `_`, so `_template.html` never goes live.

The header and the contact footer are copied into every page. When you change either one, change it in `index.html`, `blogs/index.html`, `blogs/_template.html` and every post.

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
