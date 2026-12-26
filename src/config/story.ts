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
    musicHint: 'Use the music button above for sound 🎵',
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
      title: 'The Smile Detector',
      cta: 'Open Camera & Smile 😁',
    },
    question: {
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
          label: 'D. Annoying Krishna 😏',
          response:
            'Unfortunately, Krishna has already accepted this job permanently. 😂',
        },
      ],
      tryAnother: 'Pick another answer',
      next: 'Next Mission →',
    },
    award: {
      title: 'Official Boredom Survival Award 🏆',
      awardedTo: 'Shanika',
      citation:
        'For successfully surviving another boring day and taking part in four highly unnecessary secret missions.',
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
      { text: "There's something I want to let you know." },
      { text: 'That day, when we met again and you held my hand, I went completely numb for a second—like my brain hit pause, probably for dramatic effect 😅.', moment: true },
      { text: 'The whole world slowed down, and all my stress just disappeared. I was nervous, but honestly, really happy too. 💗' },
      { text: 'Maybe it was a small moment for you, but it became a very special one for me.' },
      { text: 'And thank you—even when you were dealing with your own difficult day, you still made that moment feel lighter for me.' },
      { text: "I won't forget that. 🌷" },
    ],
    showAll: 'Show all the words',
    cta: "There's Something More ✨",
  },
  memory: {
    intro: [
      'Some moments happen only once...',
      'But somehow, we remember them for a very long time.',
    ],
    lead: 'I remember you saying something like this that day…',
    quote:
      'I know that day I wore saree and you was just looking at me. I still remember that.',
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
      title: 'Some pictures just stay...',
      subtitle: 'This one has been there a long time, and somehow I think it always will be. 💗',
      lines: [
        'Some things are difficult to forget.',
        "Maybe that's why this wallpaper is still just the eyes—until their owner says, ‘Enough of just the eyes, let's make it a full picture together.’ 😄",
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
      'I hope this little surprise made you smile, even if it was just for a moment. 💗',
      "I wanted to meet you, but definitely not like this! Next time, let's try meeting somewhere that doesn't involve doctors and medicines. 😂",
      'And please be a good patient, listen to your doctors, take proper rest, and take care of yourself.',
      "Whenever I'm around you, I feel genuinely happy.",
      'Those little moments, our conversations, and the memories we share mean a lot to me.',
      'I just want you to be happy, follow your dreams, enjoy your life, and keep that beautiful smile on your face.',
      'You already know how I feel about you.',
      'And honestly, those feelings are still the same.',
      "I don't know what the future holds, but I'm willing to wait. That's my choice, and I don't expect anything from you in return.",
      "I'm not asking you for an answer or expecting you to make any promises. I just wanted to make your day a little better.",
      'For now, please focus on getting better.',
      'Get well soon, Shanika. 🌷',
    ],
    closing: 'Still love you. ❤️',
    signoff: 'With love,',
    signature: 'Krishna',
    next: 'One Last Thing 💗',
    finale: {
      title: 'Mission accomplished! 🏆',
      line: 'Now go and have a beautiful day. 💗',
      replay: 'Repeat the Surprise 🔄',
      musicOn: 'Music On',
      musicOff: 'Music Off',
      readAgain: 'Read the letter again',
    },
  },
} as const;

export type Story = typeof story;
