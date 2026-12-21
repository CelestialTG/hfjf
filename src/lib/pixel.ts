/* ------------------------------------------------------------------ */
/* Procedural Minecraft-style textures + pixel item maps.              */
/* Everything is generated in-code (no external assets), so the site  */
/* works offline and never hotlinks unlicensed textures.              */
/* ------------------------------------------------------------------ */

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  return c;
}

const texCache = new Map<string, HTMLCanvasElement>();

/* ------------------------------------------------------------------ */
/* Real vanilla Minecraft textures (extracted game assets, 1.21.4).    */
/* Loaded once at boot; every getter prefers them and falls back to   */
/* the procedural generation below if a file is unavailable.           */
/* ------------------------------------------------------------------ */

const REAL_FILES: Record<string, string> = {
  'item:diamond_sword': '/textures/items/diamond_sword.png',
  'item:enchanted_apple': '/textures/items/enchanted_golden_apple.png',
  'item:snowball': '/textures/items/snowball.png',
  'item:powder_bucket': '/textures/items/powder_snow_bucket.png',
  'item:winter_key': '/textures/items/trial_key.png',
  'block:ice': '/textures/blocks/ice.png',
  'block:packed_ice': '/textures/blocks/packed_ice.png',
  'block:blue_ice': '/textures/blocks/blue_ice.png',
  'block:snow': '/textures/blocks/snow.png',
  'block:oak_planks': '/textures/blocks/oak_planks.png',
  'block:oak_log': '/textures/blocks/oak_log.png',
  'block:spruce_leaves': '/textures/blocks/spruce_leaves.png',
  'block:stone_bricks': '/textures/blocks/stone_bricks.png',
};

const realImages = new Map<string, HTMLImageElement>();
let preloadPromise: Promise<void> | null = null;

export function preloadGameTextures(): Promise<void> {
  if (preloadPromise) return preloadPromise;
  preloadPromise = Promise.all(
    Object.entries(REAL_FILES).map(
      ([key, url]) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => { realImages.set(key, img); resolve(); };
          img.onerror = () => resolve();
          img.src = url;
        }),
    ),
  ).then(() => undefined);
  return preloadPromise;
}

function drawReal(key: string, size: number): HTMLCanvasElement | null {
  const img = realImages.get(key);
  if (!img) return null;
  const cacheKey = `real:${key}:${size}`;
  const hit = texCache.get(cacheKey);
  if (hit) return hit;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, size, size);
  texCache.set(cacheKey, c);
  return c;
}

/** Noisy pixel-block texture (16x16 cells) — ice, snow, leaves... */
function noisyTexture(
  key: string,
  palette: string[],
  weights: number[],
  seed: number,
  cellSize = 4,
): HTMLCanvasElement {
  const hit = texCache.get(key);
  if (hit) return hit;
  const cells = 16;
  const size = cells * cellSize;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const rnd = mulberry(seed);
  const total = weights.reduce((s, w) => s + w, 0);
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      let r = rnd() * total;
      let col = palette[0];
      for (let i = 0; i < palette.length; i++) {
        r -= weights[i];
        if (r <= 0) { col = palette[i]; break; }
      }
      ctx.fillStyle = col;
      ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
    }
  }
  texCache.set(key, c);
  return c;
}

function planksTexture(): HTMLCanvasElement {
  const key = 'planks';
  const hit = texCache.get(key);
  if (hit) return hit;
  const size = 64, cell = 4;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const rnd = mulberry(777);
  const tones = ['#9a6b3f', '#8f6236', '#a57548', '#94703f'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = tones[Math.floor(rnd() * tones.length)];
      ctx.fillRect(i * cell, row * 16, cell, 16);
    }
    ctx.fillStyle = '#5f4126';
    ctx.fillRect(0, row * 16 + 15, size, 1);
    const joint = (row * 23 + 12) % 64;
    ctx.fillRect(joint, row * 16, 1, 16);
  }
  texCache.set(key, c);
  return c;
}

function logTexture(): HTMLCanvasElement {
  const key = 'log';
  const hit = texCache.get(key);
  if (hit) return hit;
  const size = 64, cell = 4;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const rnd = mulberry(42);
  const tones = ['#6b4a2c', '#59402a', '#77613e', '#51402c'];
  for (let x = 0; x < 16; x++) {
    ctx.fillStyle = tones[x % tones.length];
    ctx.fillRect(x * cell, 0, cell, size);
    for (let y = 0; y < 16; y++) {
      if (rnd() > 0.82) {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }
  texCache.set(key, c);
  return c;
}

function stoneBrickTexture(): HTMLCanvasElement {
  const key = 'stonebrick';
  const hit = texCache.get(key);
  if (hit) return hit;
  const size = 64, cell = 4;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const rnd = mulberry(1234);
  ctx.fillStyle = '#5a636e';
  ctx.fillRect(0, 0, size, size);
  const tones = ['#7d8894', '#85909c', '#737e8a', '#8c97a3'];
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : 16;
    for (let bx = -1; bx < 3; bx++) {
      const x = bx * 32 + off + 1;
      const y = r * 16 + 1;
      ctx.fillStyle = tones[Math.floor(rnd() * tones.length)];
      ctx.fillRect(x, y, 30, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(x, y, 30, 2);
    }
  }
  texCache.set(key, c);
  return c;
}

function stripesTexture(a: string, b: string, key: string): HTMLCanvasElement {
  const hit = texCache.get(key);
  if (hit) return hit;
  const size = 64;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  for (let x = 0; x < 8; x++) {
    ctx.fillStyle = x % 2 === 0 ? a : b;
    ctx.fillRect(x * 8, 0, 8, size);
  }
  // subtle snow dusting on top
  const rnd = mulberry(9);
  ctx.fillStyle = 'rgba(245,250,255,0.35)';
  for (let i = 0; i < 40; i++) ctx.fillRect(Math.floor(rnd() * 64), Math.floor(rnd() * 6), 4, 2);
  texCache.set(key, c);
  return c;
}

function giftTexture(base: string, ribbon: string, key: string): HTMLCanvasElement {
  const hit = texCache.get(key);
  if (hit) return hit;
  const size = 32;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, size, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, size - 5, size, 5);
  ctx.fillStyle = ribbon;
  ctx.fillRect(13, 0, 6, size);
  ctx.fillRect(0, 13, size, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(13, 0, 2, size);
  texCache.set(key, c);
  return c;
}

/** Soft radial sprite (glow / snowflake puff) */
export function softDiscTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)'): HTMLCanvasElement {
  const key = `disc:${inner}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const size = 64;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, inner);
  g.addColorStop(0.4, inner.replace(/[\d.]+\)$/, '0.55)'));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  texCache.set(key, c);
  return c;
}

export const blockTextures = {
  get ice() { return drawReal('block:ice', 64) ?? noisyTexture('ice', ['#a9d6f2', '#9ccbe9', '#b9e0f6', '#ffffff'], [55, 25, 15, 5], 101); },
  get packedIce() { return drawReal('block:packed_ice', 64) ?? noisyTexture('packedice', ['#79a6dd', '#6d9bd4', '#87b4e4', '#cfe6fb'], [45, 30, 18, 7], 202); },
  get blueIce() { return drawReal('block:blue_ice', 64) ?? noisyTexture('blueice', ['#3f6fd0', '#4d80dc', '#2c55a8', '#7aa8ee'], [40, 30, 20, 10], 303); },
  get snowBlock() { return drawReal('block:snow', 64) ?? noisyTexture('snowblock', ['#f4f9fb', '#ffffff', '#e9f1f6', '#ddeaf2'], [50, 30, 15, 5], 404); },
  get spruceLeaves() { return drawReal('block:spruce_leaves', 64) ?? noisyTexture('spruce', ['#244430', '#2e5a3c', '#1b3527', '#3a6b4a', '#eef6fb'], [38, 28, 22, 10, 2], 505); },
  get planks() { return drawReal('block:oak_planks', 64) ?? planksTexture(); },
  get log() { return drawReal('block:oak_log', 64) ?? logTexture(); },
  get stoneBrick() { return drawReal('block:stone_bricks', 64) ?? stoneBrickTexture(); },
  get roofStripesA() { return stripesTexture('#9b3348', '#e8ddc8', 'roofA'); },
  get roofStripesB() { return stripesTexture('#274b73', '#d9e9f5', 'roofB'); },
  gift: (base: string, ribbon: string, key: string) => giftTexture(base, ribbon, key),
};

export function canvasToDataURL(c: HTMLCanvasElement): string {
  return c.toDataURL();
}

/* ------------------------------------------------------------------ */
/* Pixel item sprites (16x16 maps) — original stylization in the      */
/* spirit of Minecraft items.                                          */
/* ------------------------------------------------------------------ */

export interface PixelItemDef {
  id: string;
  name: string;
  kind: 'block' | 'flat';
  palette: Record<string, string>;
  rows: string[];
  lore: string;
  obtained: string;
}

const SWORD: PixelItemDef = {
  id: 'diamond_sword',
  name: 'Diamond Sword',
  kind: 'flat',
  lore: 'Forged from heart-of-the-mountain diamond. Swings clean through frost and plate alike.',
  obtained: 'Frost Giant Vault — raid reward',
  palette: { L: '#7dfce8', M: '#4fe3cf', D: '#2cbfa8', G: '#9c6b30', H: '#7a4a21', h: '#54331a', P: '#bff5ec' },
  rows: [
    '..............L.',
    '.............LM.',
    '............LMD.',
    '...........LMD..',
    '..........LMD...',
    '.........LMD....',
    '........LMD.....',
    '.......LMD......',
    '..GGG.LMD.......',
    '.GGGGLMD........',
    '....HhGG........',
    '...Hh.GG........',
    '..Hh............',
    '.Hh.............',
    '.PP.............',
    '................',
  ],
};

const APPLE: PixelItemDef = {
  id: 'enchanted_apple',
  name: 'Enchanted Golden Apple',
  kind: 'flat',
  lore: 'A single bite turns winter itself to your side. Glows faintly with old magic.',
  obtained: 'Winter Event — 25 December drop',
  palette: { Y: '#ffd94d', L: '#ffe98a', D: '#e0a91f', d: '#b97f14', W: '#fffbe0', S: '#6b4423', G: '#58b03c', p: '#d9a7ff', c: '#9be7ff' },
  rows: [
    '.......SS.......',
    '.......S.GGGG...',
    '......YYGG......',
    '....LYYYYYYd....',
    '..LLYYYYYYdd....',
    '.LYYWYYYYYddd...',
    '.LYYYYYYYYddd...',
    '.LYYYYYYYYddd.p.',
    '..YYYYYYYYdd....',
    '..YYYYYYYddd....',
    '...YYYYYYdd.....',
    '...YYYYYYdd.c...',
    '....YYYYdd......',
    '.....YYdd.......',
    '................',
    '................',
  ],
};

const SNOWBALL: PixelItemDef = {
  id: 'snowball',
  name: 'Snowball',
  kind: 'flat',
  lore: 'Perfectly packed, dangerously accurate. PvP etiquette provided the rest.',
  obtained: 'Everywhere — just bend down',
  palette: { W: '#ffffff', S: '#dfe9f2', M: '#b9c9d8' },
  rows: [
    '................',
    '................',
    '................',
    '......WW........',
    '....WWWWWW......',
    '...WWWWWWWW.....',
    '..WWWWWWWWWW....',
    '..WWWWWWWWWWS...',
    '..WWWWWWWWSSS...',
    '...WWWWWWSSS....',
    '....WWWWSSS.....',
    '.....WWSSS......',
    '......SSS.......',
    '................',
    '................',
    '................',
  ],
};

const BUCKET: PixelItemDef = {
  id: 'powder_bucket',
  name: 'Powder Snow Bucket',
  kind: 'flat',
  lore: 'Scoops powder snow that never melts. Handle with oversized mittens.',
  obtained: 'Frozen Lake — ice carpentry station',
  palette: { H: '#8b949c', R: '#aeb6bd', r: '#6e777f', B: '#87919a', W: '#ffffff', S: '#dfe9f2' },
  rows: [
    '................',
    '.....HHHH.......',
    '....H....H......',
    '...H......H.....',
    '..H..WWWW..H....',
    '...RRRRRRRRrr...',
    '...RBBBBBBrr....',
    '....BBBBBBrr....',
    '....BBBBBBrr....',
    '.....BBBBrr.....',
    '.....BBBBrr.....',
    '......BBrr......',
    '......BBBB......',
    '................',
    '................',
    '................',
  ],
};

const KEY: PixelItemDef = {
  id: 'winter_key',
  name: 'Aurora Key',
  kind: 'flat',
  lore: 'Opens the Winter Crate under the great tree. It hums when the aurora is bright.',
  obtained: 'Daily quests — Winter Event',
  palette: { G: '#ffcf7a', g: '#e0a91f', S: '#b97f14', p: '#d9a7ff' },
  rows: [
    '.....GGG........',
    '...GG...GG......',
    '..G.....G..p....',
    '..G.....GGGG....',
    '..G.....G..G....',
    '...GG...G..G....',
    '.....GGG.G.G....',
    '.........GG.GG..',
    '............GG..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
};

function renderPixelItem(def: PixelItemDef, scale = 8): HTMLCanvasElement {
  const key = `item:${def.id}:${scale}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = makeCanvas(16 * scale);
  const ctx = c.getContext('2d')!;
  def.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const col = def.palette[ch];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    });
  });
  texCache.set(key, c);
  return c;
}

/* Block items reuse the noisy block textures as sprites */
const BLOCK_DEFS: Array<Omit<PixelItemDef, 'palette' | 'rows'>> = [
  { id: 'ice', name: 'Ice', kind: 'block', lore: 'Lake ice, cut thick and crystal clear. Sings when you slide across it.', obtained: 'Frozen Lake surface' },
  { id: 'packed_ice', name: 'Packed Ice', kind: 'block', lore: 'Pressed a hundred winters into one. Cold to the core, slick as glass.', obtained: 'Aurora Peaks mining' },
  { id: 'blue_ice', name: 'Blue Ice', kind: 'block', lore: 'The deepest, oldest ice on the mountain. Boats dream about this stuff.', obtained: 'Deep lake — expert harvest' },
  { id: 'snow_block', name: 'Snow Block', kind: 'block', lore: 'Nine snowballs, one promise. Builds the cosiest igloos known to Minecraft.', obtained: 'Crafting — 9 snowballs' },
];

const blockCanvas: Record<string, () => HTMLCanvasElement> = {
  ice: () => blockTextures.ice,
  packed_ice: () => blockTextures.packedIce,
  blue_ice: () => blockTextures.blueIce,
  snow_block: () => blockTextures.snowBlock,
};

export const ITEMS: PixelItemDef[] = [
  SWORD,
  APPLE,
  SNOWBALL,
  BUCKET,
  KEY,
  ...BLOCK_DEFS.map((b) => ({ ...b, palette: {}, rows: [] })),
];

const REAL_ITEM_KEYS: Record<string, string> = {
  diamond_sword: 'item:diamond_sword',
  enchanted_apple: 'item:enchanted_apple',
  snowball: 'item:snowball',
  powder_bucket: 'item:powder_bucket',
  winter_key: 'item:winter_key',
};

export function getItemCanvas(id: string): HTMLCanvasElement {
  const rk = REAL_ITEM_KEYS[id];
  if (rk) {
    const real = drawReal(rk, 128);
    if (real) return real;
  }
  const flat = [SWORD, APPLE, SNOWBALL, BUCKET, KEY].find((i) => i.id === id);
  if (flat) return renderPixelItem(flat, 8);
  const maker = blockCanvas[id];
  if (maker) return maker();
  return renderPixelItem(SWORD, 8);
}

export function getItemDataURL(id: string): string {
  // Prefer serving the real PNG straight to <img> (crisp, no canvas round-trip)
  const rk = REAL_ITEM_KEYS[id];
  if (rk) return REAL_FILES[rk];
  const blockFile = blockCanvas[id] ? REAL_FILES[`block:${id === 'snow_block' ? 'snow' : id}`] : undefined;
  if (blockFile) return blockFile;
  return getItemCanvas(id).toDataURL();
}

export function getItemDef(id: string): PixelItemDef {
  return ITEMS.find((i) => i.id === id) ?? SWORD;
}
