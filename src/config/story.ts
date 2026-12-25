/**
 * Every personal word lives in this file.
 * Edit the wording here without touching the scenes.
 */
export const people = {
  her: 'Shanika',
  me: 'Krishna',
} as const;

export const story = {
  envelope: {
    kicker: 'Special delivery for...',
    name: 'Shanika 💗',
    sub: 'Someone made something just for you.',
    ps: 'P.S. This delivery cannot be returned. 😂',
    cta: 'Open Your Surprise 💌',
    musicHint: 'Tap the music note for a softer surprise 🎵',
    sealLetter: 'S',
    stampTop: 'HANDMADE',
    stampBottom: 'WITH CARE',
  },
  letter: {
    greeting: 'Hey Shanika! 💗',
    paragraphs: [
      'I know your days are getting a little boring right now.',
      "And honestly, seeing you like that didn't feel good.",
      'I wanted to do something different to make you smile.',
      "I can't magically make you recover faster, but maybe I can make a few minutes of your day a little better.",
      'So instead of sending you another normal message, I made this little surprise for you.',
      'Now, are you ready?',
    ],
    signoff: '— Krishna',
    cta: "Let's See What You Made 👀",
  },
  mission: {
    warning: '⚠️ WARNING!',
    alert: 'Extreme boredom detected!',
    title: 'OPERATION: DEFEAT BOREDOM',
    lines: [
      'Agent Shanika, we need your help.',
      'Your mission, if you choose to accept it, is to smile at least once before leaving this website.',
    ],
    cta: 'Accept Mission 🫡',
    accepted: 'Mission accepted! Agent Shanika is officially on duty.',
    smile: {
      step: 'Mini-mission 1 of 3',
      title: 'The Smile Detector',
      prompt: 'Checking your smile status...',
      cta: 'Open Camera & Smile 😁',
      starting: 'Waking up the smile machine...',
      lookPrompt: 'Look at the camera and give me your best smile 😊',
      holdPrompt: 'Hold that smile a little longer...',
      ratingLabel: 'smile rating',
      targetNote: 'Reach 85 and the next mission unlocks.',
      privacy: 'The camera picture stays on your phone. Nothing is recorded or sent.',
      noCamera: 'Continue without the camera',
      cameraError:
        'The camera did not start. Allow camera access in your browser and try again.',
      resultTitle: 'Certified Beautiful Smile!',
      resultSub: 'Official reading: dangerously cute. 💗',
      retry:
        "If you didn't smile, please try again. This machine is very expensive. 😂",
      tryAgain: 'Try the machine again',
      disclaimer: 'The smile check uses your camera only in your browser.',
      next: 'Next Mission →',
    },
    question: {
      step: 'Mini-mission 2 of 3',
      title: 'The Impossible Question',
      prompt: 'Agent Shanika, answer this very important question.',
      question: 'What is the best medicine for boredom?',
      options: [
        {
          id: 'a',
          label: 'A. Sleeping again 😴',
          response: 'Professional sleeping champion detected! 🏆😴',
        },
        {
          id: 'b',
          label: 'B. Watching reels for 5 hours 📱',
          response: 'Your screen time report would like to have a word with you. 👀📱',
        },
        {
          id: 'c',
          label: 'C. Eating something tasty 🍫',
          response: 'A very intelligent decision. 🍫✨',
        },
        {
          id: 'd',
          label: 'D. Annoying Krishna 😂',
          response:
            'Unfortunately, Krishna has already accepted this job permanently. 😂',
        },
      ],
      tryAnother: 'Pick another answer',
      next: 'Next Mission →',
    },
    award: {
      step: 'Mini-mission 3 of 3',
      title: 'Official Boredom Survival Award 🏆',
      awardedTo: 'Shanika',
      citation:
        'For successfully surviving another boring day and completing a highly unnecessary secret mission.',
      stamp: 'APPROVED ✓',
      signed: 'Signed: Chief Bear, Department of Very Serious Missions',
      rewardLine:
        'Congratulations! Your reward is absolutely nothing... except this beautiful website. 😂',
      cta: 'Claim My Reward 🎁',
    },
  },
  handHolding: {
    eyebrow: 'Okay, jokes apart...',
    lines: [
      { text: 'Okay, jokes apart...' },
      { text: 'There is something I wanted to tell you.' },
      { text: 'That day, when we were sitting together and talking...' },
      { text: 'When you held my hand...', moment: true },
      { text: "I don't know how to explain it properly." },
      { text: 'But for a moment, I forgot all my stress and problems.' },
      { text: 'I was just happy being there with you.' },
      { text: 'Time went so fast, and I genuinely enjoyed every moment.' },
      { text: 'Maybe it was a small moment for you...' },
      { text: 'But it was a really special moment for me. 💗' },
    ],
    showAll: 'Show all the words',
    cta: "There's Something More ✨",
  },
  memory: {
    intro: [
      'Some moments happen only once...',
      'But somehow, we remember them for a very long time.',
    ],
    lead: 'Do you remember what you told me that day?',
    quote:
      'I know that day I wore saree, and you was looking at me. I still remember that.',
    reply: ['Of course I remember that day.', 'How could I forget? 😊'],
    caption: 'That day · worth keeping',
    cta: 'See What I Made ✨',
  },
  portrait: {
    eyebrow: 'A little something made of words',
    intro: ['Sometimes words are not enough...', 'So I made something out of them.'],
    loading: 'Arranging a few thousand little words...',
    skip: 'Skip the assembly',
    zoomHint: 'Zoom in. There are little messages hidden everywhere. 💗',
    gestureHint: 'Pinch or double-tap to zoom · drag to explore',
    reset: 'Show full portrait',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    next: "There's One More Thing 👁️",
    sketch: {
      title: 'And then there are the things words cannot draw...',
      lines: [
        'Some things are difficult to forget.',
        'Especially those little moments that made us happy.',
      ],
      back: 'Back to the word portrait',
      cta: 'One Last Surprise 🎁',
    },
  },
  gift: {
    eyebrow: 'Wait!',
    title: 'You thought that was everything? 👀',
    line: 'One last thing...',
    cta: 'Open It 🎁',
    openingLabel: 'Opening...',
    hugLine:
      'Sending you a virtual hug because apparently this website cannot deliver a real one. 😂',
    careLine: 'Now please take care of yourself and get well soon.',
    flowerCaption: 'A tiny bouquet, hand-delivered by bear.',
    next: 'One Final Message 💗',
  },
  final: {
    eyebrow: 'One final message',
    greeting: 'Shanika,',
    paragraphs: [
      'I hope this little surprise made you smile, even if it was just for a moment.',
      "Whenever I'm around you, I feel genuinely happy.",
      'Those little moments, our conversations, and the memories we share mean a lot to me.',
      'You already know how I feel about you.',
      'And honestly, those feelings are still the same.',
      "I don't know what the future holds, but I'm willing to wait. That's my choice, and I don't expect anything from you in return.",
      'I just want you to be happy, follow your dreams, take care of yourself, and enjoy your life.',
      'And no matter what happens, I will always be grateful for the beautiful moments we shared.',
      'Get well soon, Shanika.',
    ],
    closing: 'Still love you. ❤️',
    signoff: 'With love,',
    signature: 'Krishna',
    next: 'One Last Thing 💗',
    finale: {
      title: 'Mission accomplished!',
      line: 'Now go and have a beautiful day. 💗',
      replay: 'Replay the Surprise',
      musicOn: 'Music On',
      musicOff: 'Music Off',
      readAgain: 'Read the letter again',
    },
  },
} as const;

export type Story = typeof story;
