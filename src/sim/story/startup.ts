import type { ChapterStory } from './types';

/** Chapter 2: real customers, real investors, real fires. */
export const STARTUP_STORY: ChapterStory = {
  'seed-round': {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: 'Winter. Their name in lights.' }],
      [
        { kind: 'bubble', spot: 'top-right', tail: 'left', text: 'We raised\na million!' },
        { kind: 'caption', spot: 'bottom-right', text: 'The view cost half.', late: true },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'Launch night.' },
        {
          kind: 'bubble',
          spot: 'top-right',
          tail: 'right',
          text: "They're all clicking\nat once!",
          late: true,
        },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'Prod is on fire. Red goes first.' },
        { kind: 'bubble', spot: 'top-right', tail: 'left', text: 'Not you, Prod.', late: true },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-right',
          tail: 'left',
          text: 'A Demo Day slot!\nIs it finished?',
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'No. Next: three minutes on stage.',
          late: true,
        },
      ],
    ],
  },
  'demo-day': {
    page: [
      [
        {
          kind: 'caption',
          spot: 'top-left',
          text: 'Demo Day. Twelve startups, three minutes each.',
        },
      ],
      [
        { kind: 'bubble', spot: 'top-left', tail: 'right', text: 'We promised\na live demo.' },
        { kind: 'caption', spot: 'bottom-right', text: "It isn't finished.", late: true },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'Every investor has a feature request.' },
        { kind: 'bubble', spot: 'bottom-right', tail: 'left', text: 'Can it do AI?', late: true },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'The haze machine leaks.' },
        { kind: 'bubble', spot: 'top-right', tail: 'left', text: 'Mind the\npuddle.', late: true },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: "You're going viral, dear.\nIs that bad?",
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Next: 3 AM, in the basement.',
          late: true,
        },
      ],
    ],
  },
  'on-call': {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: '3 AM. The basement.' }],
      [
        { kind: 'caption', spot: 'top-left', text: 'Everybody saw\nthe demo.' },
        { kind: 'caption', spot: 'bottom-right', text: 'At once.', late: true },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'Moppy mops at 3 AM.\nAlways.' },
        {
          kind: 'bubble',
          spot: 'top-right',
          tail: 'left',
          text: "It won't stop\nfor us!",
          late: true,
        },
      ],
      [
        { kind: 'bubble', spot: 'top-left', tail: 'left', text: "Who's on call?" },
        { kind: 'caption', spot: 'bottom-right', text: 'Everyone.', late: true },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: 'Ten million!\nWith one condition.',
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Next: adult supervision.',
          late: true,
        },
      ],
    ],
  },
};
