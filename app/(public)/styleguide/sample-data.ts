import type { PublicProfile } from "@/types/domain";

/**
 * Fixture data for the /styleguide page only. It is NOT user content and is
 * never shown in the app. Illustrations are abstract SVGs in /public/samples.
 */
export const sampleProfile: PublicProfile = {
  id: "00000000-0000-4000-8000-000000000001",
  firstName: "Aarav",
  age: 27,
  pronouns: "he/him",
  city: "bengaluru",
  job: "Product designer",
  bio: "Weekday pixels, weekend filter coffee. Will plan the trip, will not pack until 2 am.",
  intention: "long_term",
  isVerified: true,
  isSeed: false,
  photos: [
    { id: "00000000-0000-4000-8000-0000000000a1", src: "/samples/a1.svg", alt: "Sample illustration in terracotta and cream" },
    { id: "00000000-0000-4000-8000-0000000000a2", src: "/samples/a2.svg", alt: "Sample illustration in olive and peach" },
    { id: "00000000-0000-4000-8000-0000000000a3", src: "/samples/a3.svg", alt: "Sample illustration in olive and terracotta" },
  ],
  interests: ["Filter coffee", "Bouldering", "Old Hindi songs", "Street food"],
  prompts: [
    {
      id: "00000000-0000-4000-8000-0000000000c1",
      question: "A perfect Sunday looks like",
      answer: "Idli at the corner darshini, a nap I didn't plan, and Cubbon Park at golden hour.",
    },
    {
      id: "00000000-0000-4000-8000-0000000000c2",
      question: "I'll fall for you if",
      answer: "You have strong opinions about chutney.",
    },
    {
      id: "00000000-0000-4000-8000-0000000000c3",
      question: "My most controversial take",
      answer: "Monsoon is overrated. Fight me over chai.",
    },
  ],
};

export const sampleMatch = {
  name: "Meera",
  photo: { id: "00000000-0000-4000-8000-0000000000b1", src: "/samples/b1.svg", alt: "Sample illustration in burgundy and peach" },
};

export const samplePoll = {
  question: "Chai or espresso?",
  options: [
    { id: "chai", label: "Chai, always", votes: 1 },
    { id: "espresso", label: "Espresso, obviously", votes: 0 },
  ],
};

export const sampleReplies = [
  "Okay but which chutney are we talking about?",
  "Golden hour at Cubbon Park is undefeated",
  "Monsoon slander?! Explain yourself",
];

export const sampleConversations = [
  {
    href: "/styleguide#chat",
    name: "Meera",
    photo: { src: "/samples/b1.svg", alt: "Sample illustration" },
    preview: "Coconut, obviously. Anything else is a crime.",
    time: "9:41 pm",
    unread: 2,
    online: true,
  },
  {
    href: "/styleguide#chat",
    name: "Kabir",
    photo: { src: "/samples/b2.svg", alt: "Sample illustration" },
    preview: "",
    time: "Tue",
    isNewMatch: true,
  },
  {
    href: "/styleguide#chat",
    name: "Ishita",
    photo: { src: "/samples/b3.svg", alt: "Sample illustration" },
    preview: "Haha okay, Saturday it is",
    time: "Mon",
  },
];
