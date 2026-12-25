/// <reference types="node" />

/**
 * Takes the screenshots in `docs/game/images/`. Drives headless Chrome over
 * the DevTools protocol: menus with key presses, moments of a round with
 * `?scene=<id>` (built in `src/sim/scenes.ts`, frozen once they're there).
 *
 * Usage: start `npm run dev:online` (or `npm run dev` and skip the online
 * shots with `--only`), then
 *   npm run screenshots -- [--base=http://localhost:5173] [--server=http://localhost:2567] [--only=pipeline] [--skip=online] [--cdp=9333]
 * `--only` takes shots whose name contains the text, `--skip` leaves them
 * out. `--out=<dir>` writes them somewhere other than `docs/game/images/`. `--server` is the game
 * server the page talks to; a second room member joins it from here for the
 * online lobby shot. `--query=<params>` adds URL params to every scene, like
 * `--query=quality=low`.
 * Set CHROME to the Chrome binary if it isn't in the usual place.
 */

import { type ChildProcess, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { helloFor, joinRoomByCode } from '../src/net/client';
import { CREW_GO_STEPS, CREW_GO_STEP_MS } from '../src/sim/balance';
import { CHAPTERS, LEVELS } from '../src/sim/levels';
import { SCENES, isEndingScene } from '../src/sim/sceneCatalog';
import { STORIES } from '../src/sim/story';

const args = process.argv.slice(2);
const arg = (name: string): string | undefined =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const BASE = arg('base') ?? 'http://localhost:5173';
const SERVER = arg('server') ?? 'http://localhost:2567';
const ONLY = arg('only');
const SKIP = arg('skip');
const QUERY = arg('query');
const OUT = arg('out') ?? join(import.meta.dirname, '..', 'docs', 'game', 'images');
const WIDTH = Number(arg('width') ?? 1440);
const HEIGHT = Number(arg('height') ?? 810);

/** Chrome's DevTools port: `--cdp=<port>` lets two runs work side by side. */
const PORT = Number(arg('cdp') ?? 9333);

const CHROME_PATHS = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---- A tiny DevTools protocol client ----

interface CdpMessage {
  id?: number;
  result?: Record<string, unknown>;
  error?: { message: string };
}

class Page {
  private nextId = 0;
  private readonly pending = new Map<number, (m: CdpMessage) => void>();

  constructor(private readonly ws: WebSocket) {
    ws.onmessage = (e: MessageEvent<string>) => {
      const msg = JSON.parse(e.data) as CdpMessage;
      if (msg.id === undefined) return;
      this.pending.get(msg.id)?.(msg);
      this.pending.delete(msg.id);
    };
  }

  send(method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, (m) => {
        if (m.error) reject(new Error(`${method}: ${m.error.message}`));
        else resolve(m.result ?? {});
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  /** Evaluates `expression` in the page and returns its value. */
  async eval<T>(expression: string): Promise<T> {
    const r = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    const details = r.exceptionDetails as { exception?: { description?: string } } | undefined;
    if (details) throw new Error(details.exception?.description ?? `Failed: ${expression}`);
    return (r.result as { value: T }).value;
  }

  /** Loads a page; `settle` waits for boot, asset loading and the first frames. */
  async open(path: string, settle = 2500): Promise<void> {
    await this.send('Page.navigate', { url: BASE + path });
    await sleep(settle);
  }

  /**
   * Presses and releases a key, held long enough for a frame to see it.
   * With `text` it types that text too (into a focused text box).
   */
  async key(code: string, key = code, text?: string): Promise<void> {
    const vk = VIRTUAL_KEYS[code] ?? 0;
    const base = { code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
    const down = text === undefined ? { type: 'rawKeyDown' } : { type: 'keyDown', text };
    await this.send('Input.dispatchKeyEvent', { ...down, ...base });
    await sleep(80);
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await sleep(250);
  }

  async shot(name: string, clip?: { x: number; y: number; width: number; height: number }) {
    const r = await this.send('Page.captureScreenshot', {
      format: 'webp',
      quality: 75,
      ...(clip ? { clip: { ...clip, scale: 1 } } : {}),
    });
    const file = join(OUT, `${name}.webp`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(r.data as string, 'base64'));
    console.log(`  ${name}.png`);
  }
}

const VIRTUAL_KEYS: Readonly<Record<string, number>> = {
  Backspace: 8,
  Enter: 13,
  Escape: 27,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  KeyE: 69,
  ShiftRight: 16,
};

async function launch(): Promise<{ chrome: ChildProcess; page: Page; profile: string }> {
  const bin = CHROME_PATHS.find((p) => p !== undefined && existsSync(p));
  if (!bin) throw new Error('No Chrome found; set CHROME to its binary');
  const profile = mkdtempSync(join(tmpdir(), 'isv-screens-'));
  const chrome = spawn(
    bin,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profile}`,
      `--window-size=${WIDTH},${HEIGHT}`,
      '--hide-scrollbars',
      '--mute-audio',
      '--autoplay-policy=no-user-gesture-required',
      // WebGL in headless Chrome without a GPU.
      '--enable-unsafe-swiftshader',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  let targets: { type: string; webSocketDebuggerUrl: string }[] = [];
  for (let i = 0; i < 80 && targets.length === 0; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`);
      targets = ((await res.json()) as typeof targets).filter((t) => t.type === 'page');
    } catch {
      await sleep(250);
    }
  }
  const target = targets[0];
  if (!target) throw new Error('Chrome did not start');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  const page = new Page(ws);
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 1,
    mobile: false,
  });
  // Reduced motion holds the menus' blinking cursors solid, so every shot looks the same.
  await page.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  return { chrome, page, profile };
}

// ---- Scenes ----

/** Opens a scene and waits until it froze on its moment. */
async function showScene(page: Page, id: string): Promise<void> {
  // Straight to polling: popups from the last tick fade within a second.
  await page.open(`/?scene=${id}${QUERY ? `&${QUERY}` : ''}`, 0);
  for (let i = 0; i < 200; i++) {
    if (await page.eval<boolean>(`window.isvScene?.done === true`)) {
      // Let effects that started on the last tick show.
      await sleep(150);
      return;
    }
    await sleep(50);
  }
  throw new Error(`Scene ${id} never got there`);
}

/** Where each scene's picture goes; scenes not listed go to `mechanics/<id>`. */
function sceneImage(id: string): string {
  return id.startsWith('level-') ? `levels/${id.slice('level-'.length)}` : `mechanics/${id}`;
}

// ---- Menus ----

/** Long enough for the map camera's swoop between title, lobby and level select to land. */
const SWOOP_SETTLE_MS = 1800;

/** On the crew screen: both halves of the keyboard join, then ready. */
async function crewUp(page: Page): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await page.key('KeyE');
    await page.key('ShiftRight', 'Shift');
  }
}

/** From a fresh load to the level select with two keyboard players. */
async function toLevelSelect(page: Page, query = '?unlockAll'): Promise<void> {
  await page.open(`/${query}`);
  await page.key('Enter'); // wake the title
  await page.key('Enter'); // Play
  await crewUp(page);
  await sleep(CREW_GO_STEPS * CREW_GO_STEP_MS + 300); // everyone ready: off they go
  await sleep(SWOOP_SETTLE_MS); // the camera swoops down to the van
}

/**
 * Drives the level select to chapter `chapter` (0-based), level `row`, and
 * opens its intro card. Right walks the map's road one level at a time.
 */
async function openIntro(page: Page, chapter: number, row: number): Promise<void> {
  const before = CHAPTERS.slice(0, chapter).reduce((n, c) => n + c.levels.length, 0);
  for (let i = 0; i < before + row; i++) await page.key('ArrowRight');
  await page.key('Enter');
  await sleep(500);
}

/** From a level's story page to its briefing, with a picture of the whole page. */
async function throughStory(page: Page, id: string): Promise<void> {
  // All its panels and their late lines. On a busy machine a press can come too
  // early, so look what's on the page: one press too many is the briefing.
  const panels = STORIES[id]?.page.length ?? 0;
  const shown = (): Promise<number> =>
    page.eval<number>(`document.querySelectorAll('.story-panel').length`);
  for (let i = 0; i < 60 && (await shown()) < panels; i++) {
    if ((await shown()) > 0) await page.key('KeyE');
    await sleep(700);
  }
  if ((await shown()) !== panels) throw new Error(`No story page of ${id}`);
  await sleep(1800);
  await page.shot(`screens/story-${id}`);
  await page.key('KeyE');
  await sleep(700);
}

// ---- The shots ----

type Shot = (page: Page) => Promise<void>;

const SHOTS: Record<string, Shot> = {
  async 'screens/title'(page) {
    await page.open('/');
    await page.shot('screens/title');
    await page.key('Enter');
    await sleep(400);
    await page.shot('screens/title-menu');
    // Play, Host online, Join online, Settings, Credits.
    for (let i = 0; i < 4; i++) await page.key('ArrowDown');
    await page.key('Enter');
    await sleep(400);
    await page.shot('screens/credits');
    await page.key('Escape');
    await page.key('ArrowUp');
    await page.key('Enter');
    await sleep(400);
    await page.shot('screens/settings');
    await page.key('Escape');
    for (let i = 0; i < 3; i++) await page.key('ArrowUp');
    await page.key('Enter');
    await page.key('KeyE');
    await page.key('ShiftRight', 'Shift');
    await page.key('ArrowRight');
    await sleep(SWOOP_SETTLE_MS);
    await page.shot('screens/lobby');
  },

  async 'screens/profile'(page) {
    await page.open('/');
    await page.key('Enter'); // wake the title
    for (let i = 0; i < 3; i++) await page.key('ArrowDown');
    await page.key('Enter'); // Settings
    // Sound volume, Music volume, Screen shake, Graphics, Online profile.
    for (let i = 0; i < 4; i++) await page.key('ArrowDown');
    await page.key('Enter'); // Online profile
    await sleep(400);
    await page.shot('screens/profile');
  },

  async 'screens/join-code'(page) {
    await page.open('/');
    await page.key('Enter'); // wake the title
    await page.key('ArrowDown');
    await page.key('ArrowDown');
    await page.key('Enter'); // Join online
    for (const letter of 'zzzz') await page.key(`Key${letter.toUpperCase()}`, letter, letter);
    await page.key('Enter');
    await sleep(800);
    await page.shot('screens/join-code');
  },

  async 'screens/online-lobby'(page) {
    // A name rather than "Dev 1234", for the picture.
    await page.open('/');
    await page.eval(`localStorage.setItem('isv-simulator.displayName', 'Ada')`);
    await page.open('/');
    await page.key('Enter'); // wake the title
    await page.key('ArrowDown');
    await page.key('Enter'); // Host online
    await sleep(1000);
    const code = await page.eval<string>(
      `document.querySelector('.online-code')?.textContent ?? ''`,
    );
    if (!code) throw new Error(`no room: is the game server running at ${SERVER}?`);
    await page.key('Enter'); // the host joins with the keyboard
    // Someone else joins from another machine, with a gamepad.
    const guest = await joinRoomByCode(
      SERVER,
      code,
      helloFor({ userId: '6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f', displayName: 'Grace' }),
    );
    try {
      guest.send({
        type: 'menu',
        presses: [
          {
            deviceId: 'pad-0',
            joinGroup: 'pad-0',
            join: true,
            interact: false,
            dash: false,
            menu: false,
            nav: { x: 0, y: 0 },
          },
        ],
      });
      await sleep(800);
      await page.shot('screens/online-lobby');
    } finally {
      await guest.leave();
    }
  },

  async 'screens/level-select'(page) {
    // A fresh save: later chapters still locked.
    await toLevelSelect(page, '');
    // The van parked at The Garage, the one open level.
    await sleep(1500);
    await page.shot('screens/level-select');
  },

  async 'screens/map-campaign'(page) {
    // Further into the campaign: a built save, not a playthrough. The Garage and
    // the Startup played with mixed stars (12 in all), the Scale-Up open, the
    // Enterprise still under its clouds (13 stars) and the van at Middle Management.
    const best = (bestStars: number, bestScore: number) => ({ bestStars, bestScore, plays: 2 });
    const save = {
      version: 1,
      levels: {
        garage: best(3, 260),
        'open-plan': best(2, 190),
        'scale-up': best(3, 285),
        'seed-round': best(2, 175),
        'demo-day': best(1, 120),
        'on-call': best(1, 110),
      },
      tutorialDone: true,
    };
    await page.open('/');
    await page.eval(
      `localStorage.setItem('isv-simulator.save', ${JSON.stringify(JSON.stringify(save))})`,
    );
    try {
      await toLevelSelect(page, '');
      for (let i = 0; i < 6; i++) await page.key('ArrowRight');
      await sleep(2500);
      await page.shot('screens/map-campaign');
    } finally {
      // The other shots start from a fresh save.
      await page.eval(`localStorage.removeItem('isv-simulator.save')`);
    }
  },

  async 'screens/round-start'(page) {
    await toLevelSelect(page);
    await page.key('Enter');
    await throughStory(page, 'garage');
    await page.shot('screens/intro-garage');
    await page.key('KeyE');
    await page.key('ShiftRight', 'Shift');
    // Each number pops in and fades; catch one at full strength and hold it there for the picture.
    let countdown = false;
    for (let i = 0; i < 40; i++) {
      const held = await page.eval<boolean>(`(() => {
        const e = document.querySelector('.countdown.count');
        if (!e || Number(getComputedStyle(e).opacity) < 0.95) return false;
        e.style.animationPlayState = 'paused';
        return true;
      })()`);
      if (held) {
        countdown = true;
        break;
      }
      await sleep(20);
    }
    if (!countdown) throw new Error('Both players must ready before the countdown capture');
    await page.shot('screens/countdown');
    await page.eval(
      `document.querySelector('.countdown')?.style.removeProperty('animation-play-state')`,
    );
    await sleep(2600);
    await page.shot('screens/first-level-hints');
    await page.key('Escape');
    await sleep(400);
    await page.shot('screens/pause');
  },

  async 'screens/intros'(page) {
    const intros: [string, number, number][] = [
      ['open-plan', 0, 1],
      ['scale-up', 0, 2],
      ['seed-round', 1, 0],
      ['middle-management', 2, 0],
      ['back-to-back', 3, 0],
    ];
    for (const [id, chapter, row] of intros) {
      await toLevelSelect(page);
      await openIntro(page, chapter, row);
      if (STORIES[id]) await throughStory(page, id);
      await page.shot(`screens/intro-${id}`);
    }
  },

  // Every story page and ending, by level: `--only=story-seed-round`, `--only=ending-`.
  ...Object.fromEntries(
    Object.keys(STORIES).flatMap((id): [string, Shot][] => [
      [
        `screens/story-${id}`,
        async (page) => {
          await toLevelSelect(page);
          for (let i = 0; i < LEVELS.findIndex((l) => l.id === id); i++)
            await page.key('ArrowRight');
          await page.key('Enter');
          await sleep(500);
          await throughStory(page, id);
        },
      ],
      [
        `screens/ending-${id}`,
        async (page) => {
          await showScene(page, `ending-${id}`);
          // The panel pops in, and its caption a moment later.
          await sleep(2500);
          await page.shot(`screens/ending-${id}`);
        },
      ],
    ]),
  ),

  async 'screens/results'(page) {
    await showScene(page, 'results');
    // The stars fill in one by one.
    await sleep(2500);
    await page.shot('screens/results');
  },

  async 'mechanics/orders-bar'(page) {
    await showScene(page, 'orders');
    await page.shot('mechanics/orders-bar', { x: 0, y: 0, width: WIDTH, height: 125 });
  },

  ...Object.fromEntries(
    SCENES.filter((scene) => scene.id !== 'results' && !isEndingScene(scene.id)).map(
      (scene): [string, Shot] => [
        sceneImage(scene.id),
        async (page) => {
          await showScene(page, scene.id);
          await page.shot(sceneImage(scene.id));
        },
      ],
    ),
  ),
};

async function main(): Promise<void> {
  const { chrome, page, profile } = await launch();
  let failed = 0;
  try {
    for (const [name, shot] of Object.entries(SHOTS)) {
      if (ONLY && !name.includes(ONLY)) continue;
      if (SKIP && name.includes(SKIP)) continue;
      console.log(name);
      try {
        await shot(page);
      } catch (err) {
        failed++;
        console.error(`  failed: ${(err as Error).message}`);
      }
    }
  } finally {
    chrome.kill();
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
  if (failed > 0) process.exitCode = 1;
}

await main();
