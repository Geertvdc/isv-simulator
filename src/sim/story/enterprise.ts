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
  synergy: {
    page: [
      [
        { kind: 'caption', spot: 'top-left', text: 'MONOLITH sent its executives.' },
        { kind: 'caption', spot: 'bottom-right', text: 'All of them.', late: true },
      ],
      [
        { kind: 'bubble', spot: 'top-left', tail: 'right', text: "Let's align!" },
        { kind: 'caption', spot: 'bottom-right', text: 'That means sticky notes.', late: true },
      ],
      [
        {
          kind: 'caption',
          spot: 'top-left',
          text: "When it's time to align, the walls fold away.",
        },
      ],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: "Wasn't there a door here?",
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: "There's always a way round.",
          late: true,
        },
      ],
    ],
    ending: [
      [
        { kind: 'bubble', spot: 'top-left', tail: 'right', text: 'You need a reorg.' },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'That was $400,000. Next: moving day.',
          late: true,
        },
      ],
    ],
  },
  'the-reorg': {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: 'The next morning. Moving day.' }],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: 'Silos till lunch.\nThen Matrix.',
        },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'The logo got a reorg too.' },
        {
          kind: 'bubble',
          spot: 'top-right',
          tail: 'right',
          text: "Where's the\nfull stop?",
          late: true,
        },
      ],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: 'Where do I\nsit now?',
        },
        { kind: 'caption', spot: 'bottom-right', text: 'Ask again in a minute.', late: true },
      ],
    ],
    ending: [
      [
        { kind: 'bubble', spot: 'top-left', tail: 'right', text: 'MONOLITH is for sale.' },
        { kind: 'caption', spot: 'bottom-right', text: "Next: Goliath's house.", late: true },
      ],
    ],
  },
};
