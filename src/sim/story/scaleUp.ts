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
};
