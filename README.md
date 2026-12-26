# Pratyush Kumar Singh · Portfolio

Personal portfolio of **Pratyush Kumar Singh**, a computer vision engineer at IIT Bombay working on drone detection for a DRDO anti-swarm interceptor.

**Live site:** https://darkbit404.github.io

The site looks like a tactical game menu. Home is plain HTML, CSS and JavaScript with no framework. The blog is written in Markdown and built by Jekyll, which GitHub Pages runs on every push, so publishing needs nothing installed.

It has two pages, linked from the header (**Home**, **Blogs**, **Contact**):

- **Home** (`index.html`) is the one-page portfolio. Its section links (Terminal to Contact, and Resume) sit in a bar under the hero that sticks below the header as you scroll and highlights the section in view.
- **Blogs** (`blogs/`) has two shelves: **Series**, sets of posts you read in order like a playlist, and **Articles**, standalone posts. A topic filter covers both, and there's an RSS feed. Each series has its own page listing its parts, and every part has a "Part 2 of 5" panel and previous/next links.

The header's **Contact** link scrolls to the contact footer at the end of every page.

## Features

- **Loading screen** with a progress bar and tips. It shows once per browser session, on Home only.
- **Live camera feed** (hero). Drones fly across the frame while a detector tracks them. Drag the divider to compare the raw feed with the detector output, or click a drone to lock on. A mini radar and an event feed run alongside.
- **Terminal.** You can browse the site as a folder of files with `ls`, `cd`, `cat`, `open`, `tree`, `grep` and `help`. Tab completes names and the arrow keys recall earlier commands.
- **Animated project previews.** These are a CCTV loitering alert, an MRI tumor scan with federated clients, and a Siamese face-verification match.
- **Background radar sweep** over a tactical grid, with a *Pause animation* button.
- **Reading progress** on the blog. Parts you've read get a tick, a series page offers "Continue with Part 3", and series cards show how far you are. It's kept only in your own browser.
- Scroll reveals, counting figures, scroll-spy navigation, a back-to-top button and a copy-email button.
- **Accessible.** The site works with the keyboard, respects `prefers-reduced-motion` by showing still frames and no loader, and keeps all its content readable without JavaScript.

## Files

| File | What it is |
|---|---|
| `index.html` | Home: the portfolio page |
| `blogs/index.html` | Blogs: the Series and Articles shelves, filled in from the folders below |
| `blogs/feed.xml` | RSS feed of the newest posts |
| `_series/<series-name>.md` | One per series: title, summary, status, topics, planned parts |
| `_parts/<series-name>/<part-name>.md` | One per part of a series |
| `_articles/<article-name>.md` | One per standalone article |
| `_series/_template.md`, `_parts/_template.md`, `_articles/_template.md` | Templates to copy (not published) |
| `_layouts/` | Page designs: `blog.html` (head, header, footer), `series.html`, `part.html`, `article.html` |
| `_includes/` | The blog's header and contact footer, and the read-time counter |
| `_config.yml` | Jekyll settings: where each folder's pages go |
| `style.css` | Theme, layout and animations for every page |
| `app.js` | Loader, live feed, terminal, reveals, blog filter and reading progress, for every page |
| `Gemfile` | Only for previewing the site on your machine (see Run locally) |
| `favicon.svg` | Site icon |
| `resume.pdf` | Downloadable resume |

## Write for the blog

You write Markdown files, and GitHub Pages builds the pages when you push. The hub cards, series pages, "Part 2 of 5" panels, previous/next links, read times (200 words a minute) and the feed all update by themselves. Names are lowercase words joined by hyphens.

**Start a series.** Copy `_series/_template.md` to `_series/<series-name>.md` and fill in its title, summary, status (`ongoing` or `complete`), topics, and the titles of planned parts, which show as "coming soon". Its page goes live at `blogs/<series-name>/`.

**Add a part.** Copy `_parts/_template.md` to `_parts/<series-name>/<part-name>.md`. The folder name must match the series file. Fill in the title, `part` number, date and summary, and write the part below them. If the part was listed under `planned` in the series file, delete it there. It goes live at `blogs/<series-name>/<part-name>.html`.

**Add an article.** Copy `_articles/_template.md` to `_articles/<article-name>.md`, fill in the title, date, summary and topics, and write below them. It goes live at `blogs/<article-name>.html`.

Things to know:

- A post dated in the future stays hidden until the first push after that date.
- The templates show every style: headings, lists, code (highlighted automatically), quotes and images. Put images in `blogs/images/<series-name>/` or `blogs/images/<article-name>/`.
- Files whose names start with `_` are never published, which is why the templates stay private.
- The blog's header and footer live in `_includes/`. Home has its own copy in `index.html`, so change both when either one changes.

## Run locally

Home works opened directly in a browser, or from any static server:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

The blog pages are templates that have to be built first. Opened directly, they show their template code instead of the page, and so does Home's Blogs link. To build and preview the whole site:

**Set up once** (shown for Ubuntu):

```bash
sudo apt install ruby-full ruby-bundler build-essential   # Ruby
cd path/to/darkbit404.github.io                           # the rest runs in the project folder
bundle config set --local path vendor/bundle              # keep the gems in this folder
bundle install --prefer-local                             # the same Jekyll version GitHub Pages uses
```

`--prefer-local` makes Bundler use the `openssl` that comes with Ruby. Without it, Bundler fetches a newer one that only builds if the `libssl-dev` package is installed. If an install fails partway, run it again with the flag, then run `bundle clean` to remove anything the failed attempt left behind.

**Every time**, in the project folder:

```bash
bundle exec jekyll serve --livereload
# then open http://localhost:4000 (if that port is taken, add --port 4040)
```

It rebuilds the site and reloads the page every time you save. Stop it with Ctrl+C.

The setup creates `.bundle/`, `vendor/` and `Gemfile.lock`, and the preview builds into `_site/`. Git ignores all four.

## Deploy

The site is hosted on **GitHub Pages** from the `main` branch, root folder. Pushing to `main` rebuilds and redeploys it in about a minute. If a build fails (for example, a typo in a post's header), the live site keeps its last good version and the error shows in the repository's **Actions** tab.

## Credits

Fonts are [Teko](https://fonts.google.com/specimen/Teko) and [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch) from Google Fonts. All graphics are hand-written inline SVG.

© 2026 Pratyush Kumar Singh
