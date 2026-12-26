---
# A standalone article. Files whose names start with "_" never go live, so this one doesn't. To add an article:
#   1. Copy this file to _articles/<article-name>.md, using lowercase words joined by hyphens.
#      It goes live at blogs/<article-name>.html.
#   2. Fill in the fields below and write the article under them, in Markdown.
# The hub card, Older/Newer links, the read time and the feed update by themselves.
title: Article title
date: 2027-01-15                # YYYY-MM-DD. A future date keeps it hidden until the first push after that day
summary: One sentence on what the article is about.
topics: [Topic, Another topic]  # the hub's topic filter uses these
---
Open with the point of the article: what you built, found or learned, and why it matters.

## A section heading

Body text. Use **bold** for the key phrase, `inline code` for names from code, and [links](https://example.com) for sources.

- A list item
- Another list item

### A smaller heading

```python
def greet(name):
    return f"Hello, {name}"
```

> A quote or a key takeaway.

An image: put it in blogs/images/<article-name>/ and write

![Describe what the image shows](/blogs/images/article-name/figure.png)
