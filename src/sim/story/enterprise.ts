import type { ChapterStory } from './types';

/** Chapter 4: a tower full of meetings. */
export const ENTERPRISE_STORY: ChapterStory = {
  'back-to-back': {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: 'Summer. Floor 38 of YOTTA Tower.' }],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: 'You named\na room after me?',
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Mom is booked until Friday.',
          late: true,
        },
      ],
      [
        { kind: 'caption', spot: 'bottom-left', text: 'The meetings are back to back.' },
        { kind: 'bubble', spot: 'top-right', tail: 'right', text: "You're invited!", late: true },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'When it calls your name, go and sit.' },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: "Nobody knows what it's about.",
          late: true,
        },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-right',
          tail: 'right',
          text: "They'd like to\nexplore synergies.",
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Next: MONOLITH comes to visit.',
          late: true,
        },
      ],
    ],
  },
};
