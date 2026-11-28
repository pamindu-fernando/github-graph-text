# Go Green - Contribution Graph Text Generator

Generate backdated git commits to paint text on your GitHub contribution graph.

## What it does

- Maps a target year to the GitHub contribution grid (53 weeks x 7 days, Sun-Sat).
- Renders your text with a built-in 5-row pixel font and creates commits on "painted" days.
- Fills other years with random noise commits (optional/configurable).

> This creates artificial commit history. Use responsibly.

## Requirements

- Node.js installed
- Git installed
- A GitHub account/email for commit attribution

## Quick start

```powershell
# Preview pattern (no commits created)
node generate.js --preview --text "HELLO" --year 2024

# Generate commits
node generate.js --text "HELLO" --year 2024 --name "Your Name" --email "you@example.com"
```

## Preview UI

Open `preview.html` (or `preview_UI.html`) in a browser to preview or manually paint contribution grids.

- Type text, pick year/font, and click **Apply Text**
- **Add Year** to paint multiple years; click a year tab to switch, double-click to remove
- Manually paint/erase cells with different green levels (click and drag)
- **Clear** resets the active year, **Download pattern.json** exports all painted years
- The "Generated code" panel shows pattern JSON and `generate.js` commands

### Contribution Art Studio

Open `art_preview.html` for the multi-year graph preview with click-to-color cells.

- Click a cell to cycle green levels `1-4`; Alt+click cycles backwards
- Drag to paint multiple cells; Shift+click or right-click erases a cell
- **Export JSON** downloads the current graph as a `generate.js --pattern-file` pattern
- `Ctrl+S` / `Cmd+S` also downloads the JSON

### Pattern file format

Single year:

```json
{
  "year": 2024,
  "cells": {
    "2024-01-01": 4,
    "2024-01-02": 2
  }
}
```

Multiple years:

```json
{
  "paints": [
    { "year": 2024, "cells": { "2024-01-01": 4 } },
    { "year": 2023, "cells": { "2023-01-02": 3 } }
  ]
}
```

```powershell
node generate.js --preview --pattern-file pattern.json
node generate.js --pattern-file pattern.json --name "Your Name" --email "you@example.com"
```

## CLI options

```text
--preview                 Print the contribution-grid preview, do not create commits
--text "HELLO"            Text to paint in TEXT_YEAR (default: "teKha")
--year 2024               Year to paint text (default: 2024)
--paint 2024:HELLO         Paint text in a specific year (repeatable for multiple years/texts)
--noise-years 2018,2019   Comma-separated years for random noise
--name "Your Name"        Git author name
--email "you@email.com"   Git author email (must be on your GitHub account)
--font block              Font: block (default), simple, bold
--text-commits-min N      Min commits per painted cell (default: 6)
--text-commits-max N      Max commits per painted cell (default: 12)
--noise-chance 0.35       Probability a noise day gets commits (default: 0.35)
-h, --help                Show help
```

## Multiple years / multiple texts

Use `--paint` multiple times. Painted years are automatically excluded from noise:

```powershell
node generate.js --preview --paint 2024:TEKHA --paint 2023:CODE --font simple
node generate.js --paint 2024:HELLO --paint 2022:WORLD --name "me" --email "me@example.com"
```

## Fonts

- `block` (default) - mixed case, variable width
- `simple` - clean all-caps/simple shapes, 3-wide, very readable
- `bold` - thicker/heavier caps, strong visibility

```powershell
node generate.js --preview --text "TEKHA" --year 2024 --font simple
node generate.js --preview --text "TEKHA" --year 2024 --font bold
```

## Supported characters

Full alphabet and common symbols are supported:

- `A-Z`, `a-z`, `0-9`
- Space, `. , ! ? - _ : / # + = ' " ( )`

If a character is missing, the script throws an error listing available glyphs. You can add custom glyphs in the `FONT` object in `generate.js` (each glyph is 5 rows of `#`/`.` strings).

## Replicate for another GitHub account

1. Copy this folder (or clean it).
2. Set the target account identity and text:

```powershell
Remove-Item -Recurse -Force .git -ErrorAction SilentlyContinue
git init
git config user.name "Other Name"
git config user.email "other@example.com"
node generate.js --preview --text "YOURTEXT" --year 2024
node generate.js --text "YOURTEXT" --year 2024 --name "Other Name" --email "other@example.com"
```

3. Create/push with GitHub CLI (`gh`):

```powershell
$gh = 'C:\Users\teKha\AppData\Local\gh-cli\Program Files\GitHub CLI\gh.exe'
& $gh auth login   # or: & $gh auth switch
& $gh repo create <user>/<repo> --private --source=. --remote=origin --push
```

## Make contributions show on profile

- Commit email must be verified on the target GitHub account.
- For private repos, enable **Settings → Public profile → Contributions & activity → Private contributions**.
- GitHub can take a few minutes to refresh the contribution graph.

## Regenerate cleanly

Running `generate.js` again on an existing repo appends commits. For a clean slate:

```powershell
Remove-Item -Recurse -Force .git
git init
git config user.name "Your Name"
git config user.email "you@example.com"
node generate.js --text "TEXT" --year 2024
```