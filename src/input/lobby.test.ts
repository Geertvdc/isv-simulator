import { describe, expect, it } from 'vitest';
import { type DevicePress, PressTracker } from './controller';
import {
  claimOrphanedPlayer,
  confirmingDevices,
  createLobby,
  keepPlayers,
  updateLobby,
} from './lobby';

const KB = 'keyboard';

/** What pressing Enter looks like: a join press on both keyboard schemes. */
const NO_PRESS = { join: false, interact: false, dash: false, menu: false, nav: { x: 0, y: 0 } };
const enter = (): DevicePress[] => [
  { ...NO_PRESS, deviceId: 'kb-left', joinGroup: KB, join: true },
  { ...NO_PRESS, deviceId: 'kb-right', joinGroup: KB, join: true },
];
const padA = (i: number): DevicePress => ({
  ...NO_PRESS,
  deviceId: `pad-${i}`,
  joinGroup: `pad-${i}`,
  join: true,
  interact: true,
});
const interact = (deviceId: string): DevicePress => ({
  ...NO_PRESS,
  deviceId,
  joinGroup: deviceId.startsWith('kb') ? KB : deviceId,
  interact: true,
});

describe('updateLobby', () => {
  it('starts empty', () => {
    expect(createLobby()).toEqual({ players: [], started: false });
  });

  it('joins in press order and hands out player ids (and so spawns) 1, 2, 3, 4', () => {
    const lobby = createLobby();
    expect(updateLobby(lobby, [padA(2)])).toBe(true);
    updateLobby(lobby, enter());
    updateLobby(lobby, [padA(0)]);
    updateLobby(lobby, [interact('kb-right')]);
    expect(lobby.players).toEqual([
      { playerId: 1, deviceId: 'pad-2' },
      { playerId: 2, deviceId: 'kb-left' },
      { playerId: 3, deviceId: 'pad-0' },
      { playerId: 4, deviceId: 'kb-right' },
    ]);
    expect(lobby.started).toBe(false);
  });

  it('seats only one keyboard player with Enter, however often it is pressed', () => {
    const lobby = createLobby();
    updateLobby(lobby, enter());
    expect(updateLobby(lobby, enter())).toBe(false);
    expect(lobby.players.map((p) => p.deviceId)).toEqual(['kb-left']);
    const right = createLobby();
    updateLobby(right, [interact('kb-right')]);
    updateLobby(right, enter());
    expect(right.players.map((p) => p.deviceId)).toEqual(['kb-right']);
  });

  it('never joins one device twice', () => {
    const lobby = createLobby();
    updateLobby(lobby, [padA(1)]);
    expect(updateLobby(lobby, [padA(1)])).toBe(false);
    expect(lobby.players).toHaveLength(1);
  });

  it('joins at most four players', () => {
    const lobby = createLobby();
    for (let i = 0; i < 4; i++) updateLobby(lobby, [padA(i)]);
    updateLobby(lobby, enter());
    expect(lobby.players).toHaveLength(4);
    expect(lobby.players.some((p) => p.deviceId.startsWith('kb'))).toBe(false);
  });

  it('ignores presses once started', () => {
    const lobby = createLobby();
    updateLobby(lobby, enter());
    lobby.started = true;
    expect(updateLobby(lobby, [padA(0)])).toBe(false);
    expect(lobby.players).toHaveLength(1);
  });
});

describe('confirmingDevices', () => {
  const both = [
    { playerId: 1, deviceId: 'kb-right' },
    { playerId: 2, deviceId: 'kb-left' },
    { playerId: 3, deviceId: 'pad-0' },
  ];

  it('counts Enter for the first keyboard player only', () => {
    expect([...confirmingDevices(both, enter())]).toEqual(['kb-right']);
  });

  it('counts everyone their own button, and nobody without a seat', () => {
    const presses = [interact('kb-left'), padA(0), padA(3)];
    expect([...confirmingDevices(both, presses)].sort()).toEqual(['kb-left', 'pad-0']);
  });
});

describe('keepPlayers', () => {
  it('numbers those who stay 1 to n again, with their own choices', () => {
    const lobby = createLobby();
    for (const i of [0, 1, 2]) updateLobby(lobby, [padA(i)]);
    lobby.selections = {
      1: { roleId: 'qa', ready: true },
      3: { roleId: 'backend', ready: true },
    };
    keepPlayers(lobby, (p) => p.deviceId !== 'pad-0');
    expect(lobby.players).toEqual([
      { playerId: 1, deviceId: 'pad-1' },
      { playerId: 2, deviceId: 'pad-2' },
    ]);
    expect(lobby.selections).toEqual({ 2: { roleId: 'backend', ready: true } });
  });
});

describe('PressTracker', () => {
  it('reports a button once, on the frame it goes down', () => {
    const tracker = new PressTracker();
    const reading = (join: boolean) => [
      {
        deviceId: 'pad-0',
        joinGroup: 'pad-0',
        state: {
          move: { x: 0, y: 0 },
          interact: join,
          work: false,
          dash: false,
          join,
          menu: false,
        },
      },
    ];
    expect(tracker.update(reading(true))).toHaveLength(1);
    expect(tracker.update(reading(true))).toHaveLength(0);
    expect(tracker.update(reading(false))).toHaveLength(0);
    expect(tracker.update(reading(true))).toHaveLength(1);
  });

  it('presses again after a device disappears and comes back with the button held', () => {
    const tracker = new PressTracker();
    const held = [
      {
        deviceId: 'pad-0',
        joinGroup: 'pad-0',
        state: {
          move: { x: 0, y: 0 },
          interact: true,
          work: false,
          dash: false,
          join: true,
          menu: false,
        },
      },
    ];
    tracker.update(held);
    tracker.update([]);
    expect(tracker.update(held)).toHaveLength(1);
  });

  it('reports dash presses and one menu step per push of the stick', () => {
    const tracker = new PressTracker();
    const reading = (x: number, dash = false) => [
      {
        deviceId: 'pad-0',
        joinGroup: 'pad-0',
        state: { move: { x, y: 0 }, interact: false, work: false, dash, join: false, menu: false },
      },
    ];
    expect(tracker.update(reading(0.3))).toEqual([]);
    expect(tracker.update(reading(0.8))[0]?.nav).toEqual({ x: 1, y: 0 });
    expect(tracker.update(reading(1))).toEqual([]);
    expect(tracker.update(reading(-1))[0]?.nav).toEqual({ x: -1, y: 0 });
    expect(tracker.update(reading(0))).toEqual([]);
    expect(tracker.update(reading(0, true))[0]).toMatchObject({ dash: true, nav: { x: 0, y: 0 } });
  });

  it('reports a menu press once per push', () => {
    const tracker = new PressTracker();
    const reading = (menu: boolean) => [
      {
        deviceId: 'kb-left',
        joinGroup: KB,
        state: {
          move: { x: 0, y: 0 },
          interact: false,
          work: false,
          dash: false,
          join: false,
          menu,
        },
      },
    ];
    expect(tracker.update(reading(true))[0]).toMatchObject({ menu: true, join: false });
    expect(tracker.update(reading(true))).toEqual([]);
    tracker.update(reading(false));
    expect(tracker.update(reading(true))).toHaveLength(1);
  });
});

describe('claimOrphanedPlayer', () => {
  it('gives a disconnected pad player to a new pad that presses A', () => {
    const players = [
      { playerId: 1, deviceId: 'kb-left' },
      { playerId: 2, deviceId: 'pad-0' },
      { playerId: 3, deviceId: 'pad-1' },
    ];
    const connected = new Set(['kb-left', 'pad-1', 'pad-2']);
    expect(claimOrphanedPlayer(players, [padA(2)], connected)).toBe(true);
    expect(players[1]).toEqual({ playerId: 2, deviceId: 'pad-2' });
  });

  it('leaves players alone while their pads are connected or for bound pads', () => {
    const players = [
      { playerId: 1, deviceId: 'pad-0' },
      { playerId: 2, deviceId: 'pad-1' },
    ];
    const before = structuredClone(players);
    expect(claimOrphanedPlayer(players, [padA(2)], new Set(['pad-0', 'pad-1', 'pad-2']))).toBe(
      false,
    );
    expect(claimOrphanedPlayer(players, [padA(1)], new Set(['pad-1']))).toBe(false);
    expect(players).toEqual(before);
  });

  it('never hands a keyboard player to a pad, nor a pad player to Enter', () => {
    const players = [
      { playerId: 1, deviceId: 'kb-left' },
      { playerId: 2, deviceId: 'pad-0' },
    ];
    const before = structuredClone(players);
    expect(claimOrphanedPlayer(players, enter(), new Set(['kb-left', 'kb-right']))).toBe(false);
    expect(players).toEqual(before);
  });
});
