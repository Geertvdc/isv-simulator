/**
 * Films a level's story and lays the pictures out on one sheet to look at.
 *
 *   npx vite-node scripts/filmStory.ts -- <level> <outdir> \
 *     [--shots=0,1,2,3,ending] [--players=2] [--port=5301]
 *
 * Starts its own dev server on `port` (each agent takes its own) and stops it
 * after; Vite allows one per folder, so with one running pass `--base=`. `--page` takes the pictures in the game itself, with the words on:
 * the whole comic page (`<level>-page.png`) and the ending (`<level>-end.png`).
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launchChrome, sleep } from './cdp';
import { LEVELS } from '../src/sim/levels';

const args = process.argv.slice(2).filter((a) => a !== '--');
const option = (name: string, fallback: string): string =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const [level, out = 'film'] = args.filter((a) => !a.startsWith('--'));
if (!level) throw new Error('Which level?');
const port = Number(option('port', '5301'));
const players = Number(option('players', '2'));
const dir = resolve(out);
mkdirSync(dir, { recursive: true });

/** How big each picture is on a 1440 × 810 screen. */
const SIZE: Readonly<Record<string, readonly [number, number]>> = {
  '0': [1170, 500],
  '1': [795, 500],
  '2': [905, 500],
  '3': [1060, 500],
  ending: [1370, 712],
};

const running = option('base', '');
const base = running || `http://localhost:${port}`;
const vite = running
  ? null
  : spawn('npx', ['vite', '--port', String(port), '--strictPort'], {
      stdio: 'ignore',
      detached: true,
    });
const browser = await launchChrome(port + 4000, `film${port}`, { width: 1440, height: 810 });
try {
  for (let i = 0; ; i++) {
    if (
      await fetch(base).then(
        () => true,
        () => false,
      )
    )
      break;
    if (i > 60)
      throw new Error(`No dev server on ${base}: is another one running from this folder?`);
    await sleep(250);
  }
  const { page } = browser;
  const size = (width: number, height: number): Promise<unknown> =>
    page.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
  if (args.includes('--page')) {
    await size(1440, 810);
    await page.open(`${base}/?unlockAll`, 2500);
    // Past the title, both halves of the keyboard join and are ready, and off to the map.
    for (const key of ['Enter', 'Enter']) await page.key(key);
    await sleep(800);
    for (const key of ['KeyE', 'ShiftRight', 'KeyE', 'ShiftRight']) {
      await page.key(key, key === 'ShiftRight' ? 'Shift' : undefined);
      await sleep(150);
    }
    await sleep(4500);
    for (let i = 0; i < LEVELS.findIndex((l) => l.id === level); i++) await page.key('ArrowRight');
    await page.key('Enter');
    for (let i = 0; i < 3; i++) {
      await sleep(900);
      await page.key('KeyE');
    }
    await sleep(2200);
    await page.shot(join(dir, `${level}-page.png`));
    await page.open(`${base}/?scene=ending-${level}`, 0);
    await sleep(5000);
    await page.shot(join(dir, `${level}-end.png`));
  } else
    for (const shot of option('shots', '0,1,2,3,ending').split(',')) {
      const [width, height] = SIZE[shot] ?? [1440, 810];
      await size(width, height);
      await page.open(
        `${base}/models.html?film&level=${level}&shot=${shot}&players=${players}`,
        500,
      );
      await page.waitFor(`document.title === 'film-ready'`, `shot ${shot}`, 20000);
      await sleep(700);
      await page.shot(join(dir, `${level}-${shot}-${players}.png`));
    }
} finally {
  browser.close();
  if (vite?.pid) process.kill(-vite.pid);
}
process.exit(0);
