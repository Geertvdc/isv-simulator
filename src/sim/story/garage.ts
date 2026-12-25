import type { ChapterStory } from './types';

/** Chapter 1: from Mom's garage to a biscuit works. */
export const GARAGE_STORY: ChapterStory = {
  garage: {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: "Late summer. Mom's garage." }],
      [
        { kind: 'caption', spot: 'top-left', text: 'First, the car had to go.' },
        { kind: 'caption', spot: 'bottom-right', text: 'The cat stayed.', late: true },
      ],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: "We're going to\nchange the world!",
        },
      ],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: "That's lovely.\nCan it do recipes?",
        },
        {
          kind: 'bubble',
          spot: 'bottom-right',
          tail: 'left',
          text: 'You have until dinner.\nThen I want my garage back.',
          late: true,
        },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: "Here's your first investment.\nNow get out of my garage.",
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Monday: Unit 4. It has carpet.',
          late: true,
        },
      ],
    ],
    loss: { text: "Dinner's ready.\nTry again tomorrow, dear.", from: 'Love, Mom ♥' },
  },
  'open-plan': {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: 'Monday. Unit 4, on the ring road.' }],
      [{ kind: 'bubble', spot: 'top-left', tail: 'right', text: 'It has carpet!' }],
      [
        { kind: 'caption', spot: 'top-left', text: "It didn't have walls." },
        {
          kind: 'bubble',
          spot: 'top-right',
          tail: 'left',
          text: 'Let\'s call it\n"open plan".',
          late: true,
        },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'So the desks went in the middle.' },
        {
          kind: 'bubble',
          spot: 'top-right',
          tail: 'right',
          text: "Don't walk.\nThrow it!",
          late: true,
        },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: 'I like it here.\nI left 47 comments.',
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'The first hire. Next: a place with a review room.',
          late: true,
        },
      ],
    ],
  },
  'scale-up': {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: 'Late autumn. The old biscuit works.' }],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: 'Nothing ships\nwithout a review.',
        },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'The review desk is down the hall.' },
        { kind: 'caption', spot: 'bottom-right', text: 'So is yoga.', late: true },
      ],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'left',
          text: 'It takes two of you.\nEvery time.',
        },
        { kind: 'caption', spot: 'bottom-right', text: 'And then all the way back.', late: true },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'left',
          text: "It's from an investor!\nI have two comments.",
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Next: a rooftop loft. With real customers.',
          late: true,
        },
      ],
    ],
  },
};
