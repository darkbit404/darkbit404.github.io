---
# One part of a series. Files whose names start with "_" never go live, so this one doesn't. To add a part:
#   1. Copy this file to _parts/<series-name>/<part-name>.md. The folder names the series, and must match
#      its file, _series/<series-name>.md. The part goes live at blogs/<series-name>/<part-name>.html.
#   2. Fill in the fields below and write the part under them, in Markdown.
#   3. If this part was listed under "planned" in the series file, delete its title there.
# The series page, the hub card, the "Part 2 of 5" panel, previous/next links, read times and the feed update by themselves.
title: Part title
part: 1                         # its place in the series: 1, 2, 3...
date: 2027-01-15                # YYYY-MM-DD. A future date keeps it hidden until the first push after that day
summary: One sentence on what this part covers.
# topics: [Topic]               # optional: leave out to use the series' topics
---
Open with the point of the part: what the reader will understand by the end, and how it builds on the last one.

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

An image: put it in blogs/images/<series-name>/ and write

![Describe what the image shows](/blogs/images/series-name/figure.png)
