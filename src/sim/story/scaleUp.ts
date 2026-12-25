import type { ChapterStory } from './types';

/** Chapter 3: Derek, and more people than desks. */
export const SCALE_UP_STORY: ChapterStory = {
  'middle-management': {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: 'Spring. A whole floor of their own.' }],
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'left',
          text: "Hi team! I'm Derek.\nQuick update?",
        },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: "This is Derek's office." },
        { kind: 'caption', spot: 'bottom-right', text: "That's yours.", late: true },
      ],
      [
        { kind: 'bubble', spot: 'top-right', tail: 'left', text: "Don't mind me!" },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'He walks. You walk round him.',
          late: true,
        },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'left',
          text: "Great news! We're\ndoubling the team!",
        },
        {
          kind: 'caption',
          spot: 'bottom-right',
          text: 'Next: two floors and one tiny lift.',
          late: true,
        },
      ],
    ],
  },
  hypergrowth: {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: 'Forty people started this morning.' }],
      [
        { kind: 'bubble', spot: 'top-left', tail: 'left', text: 'Which one is my desk?' },
        { kind: 'caption', spot: 'bottom-right', text: "The one you're sitting on.", late: true },
      ],
      [
        { kind: 'caption', spot: 'top-left', text: 'There is one lift.' },
        {
          kind: 'bubble',
          spot: 'top-right',
          tail: 'left',
          text: 'Room for one more!',
          late: true,
        },
      ],
      [
        { kind: 'caption', spot: 'bottom-right', text: 'Down is easy.' },
        { kind: 'bubble', spot: 'top-left', tail: 'right', text: 'Use the chute!', late: true },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'left',
          text: 'What if nobody\nhad a desk?',
        },
        { kind: 'caption', spot: 'bottom-right', text: 'Next: nobody has a desk.', late: true },
      ],
    ],
  },
  'hot-desking': {
    page: [
      [{ kind: 'caption', spot: 'top-left', text: 'Friday. Nobody has a desk.' }],
      [
        { kind: 'bubble', spot: 'top-left', tail: 'left', text: 'Just book one in the app!' },
        { kind: 'caption', spot: 'bottom-right', text: 'The app is down.', late: true },
      ],
      [
        { kind: 'caption', spot: 'bottom-left', text: 'Three floors. The stairs are closed.' },
        { kind: 'bubble', spot: 'top-left', tail: 'right', text: 'Going up?', late: true },
      ],
      [
        { kind: 'caption', spot: 'bottom-left', text: 'There are two managers now.' },
        { kind: 'bubble', spot: 'top-left', tail: 'left', text: 'Two quick updates?', late: true },
      ],
    ],
    ending: [
      [
        {
          kind: 'bubble',
          spot: 'top-left',
          tail: 'right',
          text: 'We need a\nbigger building.',
        },
        { kind: 'caption', spot: 'bottom-right', text: 'Next: the whole tower.', late: true },
      ],
    ],
  },
};
