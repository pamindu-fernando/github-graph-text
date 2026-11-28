const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const REPO = __dirname;
const DATA_FILE = path.join(REPO, 'data.json');

// Git identity - must match your GitHub account for contributions to count
let GIT_NAME = 'teKha';
let GIT_EMAIL = 'tecpamiya@gmail.com';

// Years to fill with random noise. TEXT_YEAR is reserved for the text pattern.
let NOISE_YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2025];
let TEXT_YEAR = 2024;
let TEXT = 'teKha';

// Commit intensity
let TEXT_COMMITS_MIN = 6;   // commits on "painted" pixels (darker green)
let TEXT_COMMITS_MAX = 12;
let NOISE_COMMIT_CHANCE = 0.35; // probability a day gets commits
let NOISE_COMMITS_MIN = 1;
let NOISE_COMMITS_MAX = 6;

function parseArgs(argv) {
  const args = argv.slice(2);
  const opts = { preview: false, help: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--preview' || a === '--preview-all') opts.preview = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--text') opts.text = args[++i];
    else if (a === '--year') opts.year = parseInt(args[++i], 10);
    else if (a === '--noise-years') opts.noiseYears = args[++i].split(',').map(s => parseInt(s.trim(), 10)).filter(Boolean);
    else if (a === '--name') opts.name = args[++i];
    else if (a === '--email') opts.email = args[++i];
    else if (a === '--text-commits-min') opts.textCommitsMin = parseInt(args[++i], 10);
    else if (a === '--text-commits-max') opts.textCommitsMax = parseInt(args[++i], 10);
    else if (a === '--noise-chance') opts.noiseChance = parseFloat(args[++i]);
    else if (a === '--font') opts.font = args[++i];
    else if (a === '--paint') { opts.paints = opts.paints || []; opts.paints.push(args[++i]); }
    else if (a === '--pattern-file') { opts.patternFiles = opts.patternFiles || []; opts.patternFiles.push(args[++i]); }
    else {
      console.error(`Unknown arg: ${a}`);
      opts.help = true;
    }
  }
  return opts;
}

function printHelp() {
  console.log(`
Usage: node generate.js [options]

Options:
  --preview                 Print the contribution-grid preview, do not create commits
  --text "HELLO"            Text to paint in TEXT_YEAR (default: "${TEXT}")
  --year 2024               Year to paint text (default: ${TEXT_YEAR})
  --paint 2024:HELLO         Paint text in a specific year (repeatable for multiple years)
  --pattern-file p.json      Paint from a pattern JSON file (repeatable). Format: {"year":2024,"cells":{"YYYY-MM-DD":1-4}}
  --noise-years 2018,2019   Comma-separated years for random noise (default: ${NOISE_YEARS.join(',')})
  --name "Your Name"        Git author name
  --email "you@email.com"   Git author email (must be on your GitHub account)
  --font block              Font: block (default), simple, bold
  --text-commits-min N      Min commits per painted cell (default: ${TEXT_COMMITS_MIN})
  --text-commits-max N      Max commits per painted cell (default: ${TEXT_COMMITS_MAX})
  --noise-chance 0.35       Probability a noise day gets commits (default: ${NOISE_COMMIT_CHANCE})
  -h, --help                Show help

Fonts:
  block   Mixed case, variable width (default)
  simple  Clean all-caps, 3-wide, very readable
  bold    Thicker/heavier caps, strong visibility

Examples:
  node generate.js --preview --text "HELLO" --year 2024 --font simple
  node generate.js --preview --paint 2024:TEKHA --paint 2023:CODE --font simple
  node generate.js --paint 2024:HELLO --paint 2022:WORLD --name "me" --email "me@example.com"
`);
}

// 5-row pixel fonts for the GitHub contribution grid (7 rows total, we use rows 1-5).
// '#' = painted, '.' = empty. Glyph widths vary. Use --font to select.
const FONTS = {
  block: {
    A: ['.#.', '#.#', '###', '#.#', '#.#'],
    B: ['##.', '#.#', '##.', '#.#', '##.'],
    C: ['.##', '#..', '#..', '#..', '.##'],
    D: ['##.', '#.#', '#.#', '#.#', '##.'],
    E: ['###', '#..', '##.', '#..', '###'],
    F: ['###', '#..', '##.', '#..', '#..'],
    G: ['.##', '#..', '#.#', '#.#', '.##'],
    H: ['#.#', '#.#', '###', '#.#', '#.#'],
    I: ['###', '.#.', '.#.', '.#.', '###'],
    J: ['..#', '..#', '..#', '#.#', '.#.'],
    K: ['#.#', '#.#', '##.', '#.#', '#.#'],
    L: ['#..', '#..', '#..', '#..', '###'],
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
    N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
    O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
    P: ['##.', '#.#', '##.', '#..', '#..'],
    Q: ['.##.', '#..#', '#..#', '#.##', '.###'],
    R: ['##.', '#.#', '##.', '#.#', '#.#'],
    S: ['.##', '#..', '.#.', '..#', '##.'],
    T: ['###', '.#.', '.#.', '.#.', '.#.'],
    U: ['#.#', '#.#', '#.#', '#.#', '.##'],
    V: ['#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
    W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
    X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
    Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
    Z: ['###', '..#', '.#.', '#..', '###'],
    a: ['...', '.##', '#.#', '#.#', '.##'],
    b: ['#..', '#..', '##.', '#.#', '##.'],
    c: ['...', '.##', '#..', '#..', '.##'],
    d: ['..#', '..#', '.##', '#.#', '.##'],
    e: ['...', '.##', '###', '#..', '.##'],
    f: ['..#', '.#.', '###', '.#.', '.#.'],
    g: ['.##', '#.#', '.##', '..#', '##.'],
    h: ['#..', '#..', '##.', '#.#', '#.#'],
    i: ['.#.', '...', '.#.', '.#.', '.#.'],
    j: ['..#', '...', '..#', '..#', '##.'],
    k: ['#..', '#.#', '##.', '#.#', '#.#'],
    l: ['##.', '.#.', '.#.', '.#.', '###'],
    m: ['.....', '##.#.', '#.#.#', '#.#.#', '#.#.#'],
    n: ['...', '##.', '#.#', '#.#', '#.#'],
    o: ['...', '.#.', '#.#', '#.#', '.#.'],
    p: ['##.', '#.#', '##.', '#..', '#..'],
    q: ['.##', '#.#', '.##', '..#', '..#'],
    r: ['...', '#.#', '##.', '#..', '#..'],
    s: ['...', '.##', '##.', '..#', '##.'],
    t: ['.#.', '###', '.#.', '.#.', '.##'],
    u: ['...', '#.#', '#.#', '#.#', '.##'],
    v: ['...', '#.#', '#.#', '#.#', '.#.'],
    w: ['.....', '#...#', '#.#.#', '#.#.#', '.#.#.'],
    x: ['...', '#.#', '.#.', '.#.', '#.#'],
    y: ['#.#', '#.#', '.##', '..#', '.#.'],
    z: ['...', '###', '..#', '#..', '###'],
    '0': ['.##.', '#..#', '#.##', '##.#', '.##.'],
    '1': ['.#.', '##.', '.#.', '.#.', '###'],
    '2': ['##.', '..#', '.#.', '#..', '###'],
    '3': ['##.', '..#', '.#.', '..#', '##.'],
    '4': ['#.#', '#.#', '###', '..#', '..#'],
    '5': ['###', '#..', '##.', '..#', '##.'],
    '6': ['.##', '#..', '##.', '#.#', '.##'],
    '7': ['###', '..#', '.#.', '.#.', '.#.'],
    '8': ['.##.', '#..#', '.##.', '#..#', '.##.'],
    '9': ['.##', '#.#', '.##', '..#', '##.'],
    ' ': ['..', '..', '..', '..', '..'],
    '.': ['...', '...', '...', '...', '.#.'],
    ',': ['...', '...', '...', '.#.', '#..'],
    '!': ['.#.', '.#.', '.#.', '...', '.#.'],
    '?': ['##.', '..#', '.#.', '...', '.#.'],
    '-': ['...', '...', '###', '...', '...'],
    '_': ['...', '...', '...', '...', '###'],
    ':': ['...', '.#.', '...', '.#.', '...'],
    '/': ['..#', '..#', '.#.', '#..', '#..'],
    '#': ['.#.#.', '#####', '.#.#.', '#####', '.#.#.'],
    '+': ['...', '.#.', '###', '.#.', '...'],
    '=': ['...', '###', '...', '###', '...'],
    "'": ['.#.', '#..', '...', '...', '...'],
    '"': ['#.#', '#.#', '...', '...', '...'],
    '(': ['.#', '#.', '#.', '#.', '.#'],
    ')': ['#.', '.#', '.#', '.#', '#.'],
  },

  // Simple: clean all-caps 3-wide glyphs, easy to read on the contribution grid.
  simple: {
    A: ['.#.', '#.#', '###', '#.#', '#.#'],
    B: ['##.', '#.#', '##.', '#.#', '##.'],
    C: ['###', '#..', '#..', '#..', '###'],
    D: ['##.', '#.#', '#.#', '#.#', '##.'],
    E: ['###', '#..', '###', '#..', '###'],
    F: ['###', '#..', '###', '#..', '#..'],
    G: ['###', '#..', '#.#', '#.#', '###'],
    H: ['#.#', '#.#', '###', '#.#', '#.#'],
    I: ['###', '.#.', '.#.', '.#.', '###'],
    J: ['###', '..#', '..#', '#.#', '###'],
    K: ['#.#', '#.#', '##.', '#.#', '#.#'],
    L: ['#..', '#..', '#..', '#..', '###'],
    M: ['#.#', '###', '###', '#.#', '#.#'],
    N: ['###', '#.#', '#.#', '#.#', '#.#'],
    O: ['###', '#.#', '#.#', '#.#', '###'],
    P: ['###', '#.#', '###', '#..', '#..'],
    Q: ['###', '#.#', '#.#', '###', '..#'],
    R: ['###', '#.#', '##.', '#.#', '#.#'],
    S: ['###', '#..', '###', '..#', '###'],
    T: ['###', '.#.', '.#.', '.#.', '.#.'],
    U: ['#.#', '#.#', '#.#', '#.#', '###'],
    V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
    W: ['#.#', '#.#', '###', '###', '#.#'],
    X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
    Y: ['#.#', '#.#', '###', '.#.', '.#.'],
    Z: ['###', '..#', '.#.', '#..', '###'],
    '0': ['###', '#.#', '#.#', '#.#', '###'],
    '1': ['##.', '.#.', '.#.', '.#.', '###'],
    '2': ['###', '..#', '###', '#..', '###'],
    '3': ['###', '..#', '###', '..#', '###'],
    '4': ['#.#', '#.#', '###', '..#', '..#'],
    '5': ['###', '#..', '###', '..#', '###'],
    '6': ['###', '#..', '###', '#.#', '###'],
    '7': ['###', '..#', '..#', '..#', '..#'],
    '8': ['###', '#.#', '###', '#.#', '###'],
    '9': ['###', '#.#', '###', '..#', '###'],
    ' ': ['..', '..', '..', '..', '..'],
    '.': ['...', '...', '...', '...', '#..'],
    '!': ['#..', '#..', '#..', '...', '#..'],
    '?': ['###', '..#', '.#.', '...', '.#.'],
    '-': ['...', '...', '###', '...', '...'],
    '_': ['...', '...', '...', '...', '###'],
    ':': ['...', '#..', '...', '#..', '...'],
    '/': ['..#', '..#', '.#.', '#..', '#..'],
    '(': ['.#.', '#..', '#..', '#..', '.#.'],
    ')': ['.#.', '..#', '..#', '..#', '.#.'],
  },

  // Bold: thicker/heavier 4-wide caps for strong visibility.
  bold: {
    A: ['.##.', '#..#', '####', '#..#', '#..#'],
    B: ['###.', '#..#', '###.', '#..#', '###.'],
    C: ['.###', '#...', '#...', '#...', '.###'],
    D: ['###.', '#..#', '#..#', '#..#', '###.'],
    E: ['####', '#...', '###.', '#...', '####'],
    F: ['####', '#...', '###.', '#...', '#...'],
    G: ['.###', '#...', '#.##', '#..#', '.###'],
    H: ['#..#', '#..#', '####', '#..#', '#..#'],
    I: ['###', '.#.', '.#.', '.#.', '###'],
    J: ['.###', '..#.', '..#.', '#.#.', '.#..'],
    K: ['#..#', '#.#.', '##..', '#.#.', '#..#'],
    L: ['#...', '#...', '#...', '#...', '####'],
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
    N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
    O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
    P: ['###.', '#..#', '###.', '#...', '#...'],
    Q: ['.##.', '#..#', '#..#', '#.##', '.###'],
    R: ['###.', '#..#', '###.', '#.#.', '#..#'],
    S: ['.###', '#...', '.##.', '...#', '###.'],
    T: ['####', '.##.', '.##.', '.##.', '.##.'],
    U: ['#..#', '#..#', '#..#', '#..#', '.##.'],
    V: ['#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
    W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
    X: ['#..#', '#..#', '.##.', '#..#', '#..#'],
    Y: ['#..#', '#..#', '.##.', '.##.', '.##.'],
    Z: ['####', '...#', '.##.', '#...', '####'],
    '0': ['.##.', '#..#', '#..#', '#..#', '.##.'],
    '1': ['.##.', '###.', '.##.', '.##.', '####'],
    '2': ['###.', '...#', '.##.', '#...', '####'],
    '3': ['###.', '...#', '.##.', '...#', '###.'],
    '4': ['#..#', '#..#', '####', '...#', '...#'],
    '5': ['####', '#...', '###.', '...#', '###.'],
    '6': ['.###', '#...', '###.', '#..#', '.##.'],
    '7': ['####', '...#', '..#.', '.#..', '.#..'],
    '8': ['.##.', '#..#', '.##.', '#..#', '.##.'],
    '9': ['.##.', '#..#', '.###', '...#', '###.'],
    ' ': ['...', '...', '...', '...', '...'],
    '.': ['...', '...', '...', '...', '##.'],
    '!': ['##.', '##.', '##.', '...', '##.'],
    '-': ['....', '....', '####', '....', '....'],
    '_': ['....', '....', '....', '....', '####'],
  },
};

let FONT_NAME = 'block';
let FONT = FONTS[FONT_NAME];

const CLI = parseArgs(process.argv);
if (CLI.help) { printHelp(); process.exit(0); }
if (CLI.text !== undefined) TEXT = CLI.text;
if (CLI.year !== undefined) TEXT_YEAR = CLI.year;
if (CLI.noiseYears !== undefined) NOISE_YEARS = CLI.noiseYears;
if (CLI.name !== undefined) GIT_NAME = CLI.name;
if (CLI.email !== undefined) GIT_EMAIL = CLI.email;
if (CLI.textCommitsMin !== undefined) TEXT_COMMITS_MIN = CLI.textCommitsMin;
if (CLI.textCommitsMax !== undefined) TEXT_COMMITS_MAX = CLI.textCommitsMax;
if (CLI.noiseChance !== undefined) NOISE_COMMIT_CHANCE = CLI.noiseChance;
if (CLI.font !== undefined) {
  const f = CLI.font.toLowerCase();
  if (!FONTS[f]) {
    console.error(`Unknown font: ${CLI.font}. Available: ${Object.keys(FONTS).join(', ')}`);
    process.exit(1);
  }
  FONT_NAME = f;
  FONT = FONTS[f];
}

let PAINTS = [];
if (CLI.paints && CLI.paints.length > 0) {
  for (const p of CLI.paints) {
    const idx = p.indexOf(':');
    if (idx === -1) {
      console.error(`Invalid --paint value: ${JSON.stringify(p)}. Expected format YEAR:TEXT, e.g. 2024:HELLO`);
      process.exit(1);
    }
    const year = parseInt(p.slice(0, idx), 10);
    const text = p.slice(idx + 1);
    if (!Number.isInteger(year) || !text) {
      console.error(`Invalid --paint value: ${JSON.stringify(p)}. Expected format YEAR:TEXT, e.g. 2024:HELLO`);
      process.exit(1);
    }
    PAINTS.push({ year, text });
  }
} else {
  PAINTS = [{ year: TEXT_YEAR, text: TEXT }];
}

function parsePatternCells(data) {
  const cells = {};
  if (Array.isArray(data.cells)) {
    for (const c of data.cells) {
      if (c && c.date && c.level) cells[c.date] = Math.max(1, Math.min(4, parseInt(c.level, 10)));
    }
  } else if (data.cells && typeof data.cells === 'object') {
    for (const [date, level] of Object.entries(data.cells)) {
      const lv = parseInt(level, 10);
      if (lv > 0) cells[date] = Math.max(1, Math.min(4, lv));
    }
  }
  return cells;
}

if (CLI.patternFiles && CLI.patternFiles.length > 0) {
  for (const pf of CLI.patternFiles) {
    const raw = fs.readFileSync(pf, 'utf8');
    const data = JSON.parse(raw);
    const entries = Array.isArray(data.paints) ? data.paints : [data];
    for (const entry of entries) {
      const year = parseInt(entry.year, 10);
      if (!Number.isInteger(year)) throw new Error(`Pattern file ${pf} missing integer "year"`);
      PAINTS.push({ year, text: entry.text || '(pattern)', patternCells: parsePatternCells(entry) });
    }
  }
}

// Avoid painting noise over text years unless explicitly requested
const paintedYearSet = new Set(PAINTS.map(p => p.year));
NOISE_YEARS = NOISE_YEARS.filter(y => !paintedYearSet.has(y));

function git(cmd) {
  return execSync(cmd, { cwd: REPO, stdio: 'pipe', encoding: 'utf8' });
}

function sleepMs() { /* no-op; commits are synchronous */ }

function startOfDayUTC(year, monthIndex, day) {
  return new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));
}

function formatDate(d) {
  return d.toISOString();
}

function addDays(d, days) {
  const n = new Date(d.getTime());
  n.setUTCDate(n.getUTCDate() + days);
  return n;
}

function getYearGrid(year) {
  // GitHub graph: columns are weeks, rows 0-6 are Sun-Sat.
  // Find Sunday on or before Jan 1.
  const jan1 = startOfDayUTC(year, 0, 1);
  const dayOfWeek = jan1.getUTCDay(); // 0=Sun
  const gridStart = addDays(jan1, -dayOfWeek);

  // Build map from date string (YYYY-MM-DD) to {col,row,date}
  const cells = [];
  const byDate = new Map();
  // 53 weeks covers any year
  for (let col = 0; col < 53; col++) {
    for (let row = 0; row < 7; row++) {
      const date = addDays(gridStart, col * 7 + row);
      if (date.getUTCFullYear() !== year) continue;
      const key = date.toISOString().slice(0, 10);
      const cell = { col, row, date, key };
      cells.push(cell);
      byDate.set(key, cell);
    }
  }
  return { gridStart, cells, byDate };
}

function getGlyph(ch) {
  if (FONT[ch]) return FONT[ch];
  // try case-insensitive fallback
  const upper = ch.toUpperCase();
  const lower = ch.toLowerCase();
  if (FONT[upper]) return FONT[upper];
  if (FONT[lower]) return FONT[lower];
  const available = Object.keys(FONT).join('');
  throw new Error(`No font glyph for character ${JSON.stringify(ch)}. Available: ${available}`);
}

function renderText(text) {
  // Compose glyphs horizontally with 1-col spacing
  const glyphs = [];
  for (const ch of text) glyphs.push(getGlyph(ch));
  const height = 5;
  const rows = Array.from({ length: height }, () => '');
  glyphs.forEach((g, i) => {
    for (let r = 0; r < height; r++) rows[r] += g[r];
    if (i < glyphs.length - 1) for (let r = 0; r < height; r++) rows[r] += '.';
  });
  return rows; // 5 strings
}

function getTextCells(year, text) {
  const { cells, byDate } = getYearGrid(year);
  const pattern = renderText(text); // 5 rows
  const patternWidth = pattern[0].length;
  const patternHeight = pattern.length; // 5

  // Center horizontally within the year's 53 columns
  const startCol = Math.max(0, Math.floor((53 - patternWidth) / 2));
  // Place vertically: rows 1-5 on the GitHub graph (leave Sun row 0 and Sat row 6 empty)
  const startRow = 1;

  const painted = new Set();
  for (let r = 0; r < patternHeight; r++) {
    for (let c = 0; c < patternWidth; c++) {
      if (pattern[r][c] !== '#') continue;
      const col = startCol + c;
      const row = startRow + r;
      // find cell
      for (const cell of cells) {
        if (cell.col === col && cell.row === row) {
          painted.add(cell.key);
        }
      }
    }
  }
  return { painted, pattern, startCol, startRow };
}

function previewYear(year, text, patternCells) {
  const { cells } = getYearGrid(year);
  const grid = Array.from({ length: 7 }, () => Array.from({ length: 53 }, () => ' '));
  for (const cell of cells) grid[cell.row][cell.col] = '.';
  let paintedCount = 0;
  let meta = '';
  if (patternCells) {
    for (const cell of cells) {
      const lv = parseInt(patternCells[cell.key], 10);
      if (lv > 0) { grid[cell.row][cell.col] = String(Math.max(1, Math.min(4, lv))); paintedCount++; }
    }
    meta = `pattern`;
  } else {
    const { painted, startCol, startRow, pattern } = getTextCells(year, text);
    for (const cell of cells) if (painted.has(cell.key)) grid[cell.row][cell.col] = '#';
    paintedCount = painted.size;
    meta = `text="${text}", font=${FONT_NAME}, startCol=${startCol}, startRow=${startRow}, patternW=${pattern[0].length}`;
  }
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  console.log(`\n${year} preview (${meta}):`);
  for (let r = 0; r < 7; r++) console.log(dayNames[r] + ' ' + grid[r].join(''));
  console.log(`Painted cells: ${paintedCount}`);
}

function makeCommit(date, message) {
  const iso = formatDate(date);
  fs.writeFileSync(DATA_FILE, JSON.stringify({ date: iso, message, rand: Math.random() }));
  git(`git add "${path.basename(DATA_FILE)}"`);
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: GIT_NAME,
    GIT_AUTHOR_EMAIL: GIT_EMAIL,
    GIT_COMMITTER_NAME: GIT_NAME,
    GIT_COMMITTER_EMAIL: GIT_EMAIL,
    GIT_AUTHOR_DATE: iso,
    GIT_COMMITTER_DATE: iso,
  };
  execSync(`git commit -m "${message.replace(/"/g, '\\"')}" --quiet`, {
    cwd: REPO,
    stdio: 'pipe',
    encoding: 'utf8',
    env,
  });
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generate() {
  console.log(`Repo: ${REPO}`);
  console.log(`Author: ${GIT_NAME} <${GIT_EMAIL}>`);
  console.log(`Paints: ${PAINTS.map(p => `${p.year}:"${p.text}"`).join(', ')}`);
  console.log(`Noise years: ${NOISE_YEARS.join(', ')}`);

  // Ensure git identity in repo (local)
  git(`git config user.name "${GIT_NAME}"`);
  git(`git config user.email "${GIT_EMAIL}"`);

  let total = 0;

  // 1) Noise years
  for (const year of NOISE_YEARS) {
    const { cells } = getYearGrid(year);
    console.log(`\nGenerating noise for ${year} (${cells.length} days in year)...`);
    let yearCommits = 0;
    for (const cell of cells) {
      if (Math.random() > NOISE_COMMIT_CHANCE) continue;
      const n = randInt(NOISE_COMMITS_MIN, NOISE_COMMITS_MAX);
      for (let i = 0; i < n; i++) {
        // spread commits through the day
        const d = new Date(cell.date.getTime());
        d.setUTCHours(8 + randInt(0, 12), randInt(0, 59), randInt(0, 59));
        makeCommit(d, `chore: update ${cell.key} #${i + 1}`);
        yearCommits++;
        total++;
      }
    }
    console.log(`  ${year}: ${yearCommits} commits`);
  }

  // 2) Painted years (text or pattern)
  for (const paint of PAINTS) {
    const { year, text, patternCells } = paint;
    const { cells } = getYearGrid(year);
    let paintedMap = null; // date -> level
    if (patternCells) {
      paintedMap = new Map(Object.entries(patternCells).map(([k, v]) => [k, Math.max(1, Math.min(4, parseInt(v, 10)))]));
      console.log(`\nGenerating ${year} from pattern (${paintedMap.size} painted cells)...`);
    } else {
      const { painted } = getTextCells(year, text);
      paintedMap = new Map([...painted].map(k => [k, 4]));
      console.log(`\nGenerating ${year} with text "${text}" (${paintedMap.size} painted cells)...`);
    }
    let yearCommits = 0;
    for (const cell of cells) {
      const level = paintedMap.get(cell.key) || 0;
      if (level > 0) {
        const ranges = { 1: [1, 2], 2: [3, 4], 3: [5, 7], 4: [TEXT_COMMITS_MIN, TEXT_COMMITS_MAX] };
        const [lo, hi] = ranges[level] || ranges[4];
        const n = randInt(lo, hi);
        for (let i = 0; i < n; i++) {
          const d = new Date(cell.date.getTime());
          d.setUTCHours(9 + randInt(0, 10), randInt(0, 59), randInt(0, 59));
          makeCommit(d, `feat: ${text || 'pattern'} ${cell.key} L${level} #${i + 1}`);
          yearCommits++;
          total++;
        }
      } else {
        if (Math.random() < 0.05) {
          const d = new Date(cell.date.getTime());
          d.setUTCHours(12, randInt(0, 59), randInt(0, 59));
          makeCommit(d, `chore: ${cell.key}`);
          yearCommits++;
          total++;
        }
      }
    }
    console.log(`  ${year}: ${yearCommits} commits`);
  }

  console.log(`\nDone. Total commits: ${total}`);
  console.log(`Next: add your remote and push:`);
  console.log(`  git remote add origin https://github.com/<you>/<repo>.git`);
  console.log(`  git branch -M main`);
  console.log(`  git push -u origin main`);
}

// CLI entry
if (CLI.preview) {
  for (const p of PAINTS) previewYear(p.year, p.text, p.patternCells);
  for (const y of NOISE_YEARS) {
    const { cells } = getYearGrid(y);
    console.log(`${y}: ${cells.length} days`);
  }
} else {
  generate();
}
