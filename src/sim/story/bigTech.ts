import type { ChapterStory } from './types';

/** Chapter 5: on MONOLITH's old campus. */
export const BIG_TECH_STORY: ChapterStory = {
  'the-atrium': {
    page: [
      [
        { kind: 'caption', spot: 'top-left', text: "Autumn again.\nMONOLITH's campus." },
        { kind: 'caption', spot: 'bottom-right', text: 'Theirs now.', late: true },
      ],
      [
        { kind: 'bubble', spot: 'top-left', tail: 'left', text: "That's my car!" },
        { kind: 'caption', spot: 'bottom-right', text: 'Where it all began.', late: true },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'The old mail belts still run.' },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Nobody knows how to stop them.',
          late: true,
        },
      ],
      [
        { kind: 'bubble', spot: 'top-left', tail: 'left', text: "Don't drop it." },
        { kind: 'caption', spot: 'bottom-right', text: "It's a long way down.", late: true },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'left',
          text: "We'd like to\nrethink everything.",
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Next: a two-week design sprint.',
          late: true,
        },
      ],
    ],
  },
  'design-sprint': {
    page: [
      [
        {
          kind: 'caption',
          spot: 'top-left',
          text: 'Two weeks later.\nThe prototype is live.',
        },
      ],
      [
        { kind: 'bubble', spot: 'top-left', tail: 'right', text: "It's all cardboard!" },
        { kind: 'caption', spot: 'bottom-right', text: 'Everybody loved it.', late: true },
      ],
      [{ kind: 'caption', spot: 'top-left', text: 'Draw it first. Then build it.' }],
      [
        { kind: 'caption', spot: 'top-left', text: 'One at a time, please.' },
        {
          kind: 'bubble',
          spot: 'bottom-right',
          tail: 'left',
          text: 'The door is cardboard too!',
          late: true,
        },
      ],
    ],
    ending: [
      [
        { kind: 'bubble', spot: 'top-left', tail: 'right', text: 'Cardboard!' },
        { kind: 'bubble', spot: 'top-right', tail: 'left', text: 'Walls!' },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: "Next: two towers that don't talk.",
          late: true,
        },
      ],
    ],
  },
  monorepo: {
    page: [
      [
        { kind: 'caption', spot: 'top-left', text: 'The front end lives here.' },
        { kind: 'caption', spot: 'bottom-right', text: 'The back end lives there.', late: true },
      ],
      [{ kind: 'bubble', spot: 'top-left', tail: 'left', text: 'We only do\nlight mode.' }],
      [{ kind: 'bubble', spot: 'top-right', tail: 'right', text: 'We only do\ndark mode.' }],
      [
        { kind: 'caption', spot: 'top-left', text: 'One repo. They have to merge.' },
        { kind: 'bubble', spot: 'top-right', tail: 'right', text: 'You go first.', late: true },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'left',
          text: 'It works on\nboth machines!',
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Next: a hackathon, all night.',
          late: true,
        },
      ],
    ],
  },
  hackathon: {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: 'One night. The whole company.' }],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: "It's warmer than\nthe garage.",
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Every screen they ever owned.',
          late: true,
        },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'One tent for\nevery chapter.' },
        {
          kind: 'bubble',
          spot: 'top-right',
          tail: 'right',
          text: 'I reviewed\nthe tents.',
          late: true,
        },
      ],
      [
        { kind: 'bubble', spot: 'top-left', tail: 'right', text: 'Dinner was at six, dear.' },
        { kind: 'caption', spot: 'bottom-right', text: 'Ship it by sunrise.', late: true },
      ],
    ],
    ending: [
      [
        { kind: 'caption', spot: 'top-left', text: 'The winners quit the next morning.' },
        {
          kind: 'caption',
          spot: 'top-right',
          text: "To start a company.\nIn their mom's garage.",
          late: true,
        },
      ],
    ],
  },
};
