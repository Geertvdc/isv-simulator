import { type CastMember, StorySet } from '../render/three/story/StorySet';
import { ENDING_SHOTS, STORY_SHOTS, crewShot } from '../render/three/story/shots';
import { getStage } from '../render/three/stage';

/**
 * `/models.html?film`: the story's shots, one at a time, to frame them:
 * `&level=` the level's id (the garage if left out), `&shot=0` to 3 for its page,
 * `&shot=ending` or `&shot=crew`, `&players=` 1 to 4.
 */
const params = new URLSearchParams(window.location.search);
document.querySelector('header')?.remove();
const holder = document.createElement('div');
holder.style.cssText = 'position:fixed;inset:0;z-index:0';
document.body.append(holder);

const ROLES = ['generalist', 'frontend', 'platform', 'qa'] as const;
const players = Number(params.get('players') ?? 2);
const cast: CastMember[] = ROLES.slice(0, players).map((roleId, i) => ({
  playerId: i + 1,
  roleId,
}));
const stage = getStage(holder);
stage.setGraphics('high');
const level = params.get('level') ?? 'garage';
const set = new StorySet(stage, level);
set.setCast(cast);
const name = params.get('shot') ?? '0';
const shot =
  name === 'crew'
    ? crewShot(cast.map((_, i) => i === 0 && players > 1))
    : name === 'ending'
      ? ENDING_SHOTS[level]?.[0]
      : STORY_SHOTS[level]?.[Number(name)];
let frames = 0;
let last = performance.now();
const start = last;
const draw = (now: number): void => {
  if (shot)
    set.draw(shot, {
      width: window.innerWidth,
      height: window.innerHeight,
      shownMs: now - start,
      timeMs: now,
      deltaMs: now - last,
    });
  last = now;
  if (++frames === 20) document.title = 'film-ready';
  requestAnimationFrame(draw);
};
requestAnimationFrame(draw);
