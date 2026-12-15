import { Calendar, ChefHat, ReceiptText, ShieldCheck, Sparkle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface HelpFaq {
  question: string;
  answer: string;
}

export interface HelpTopic {
  /** Anchor id on the page, e.g. #topic-booking. */
  id: string;
  title: string;
  /** The one-line summary on the topic card. */
  summary: string;
  icon: LucideIcon;
  faqs: HelpFaq[];
}

/** Every help-centre question, grouped by topic, in the order the page shows them. */
export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'topic-booking',
    title: 'Booking',
    summary: 'Sending a request, timings, and what happens once a provider answers.',
    icon: Calendar,
    faqs: [
      {
        question: 'How does booking work?',
        answer:
          'Pick a provider and a package, tell them about your event, and add your card. The card is authorized rather than charged. The provider has 24 hours to answer: accept and your booking is confirmed and the card is charged; decline, or let the window lapse, and the authorization is released.',
      },
      {
        question: 'What happens after I submit a request?',
        answer:
          'The provider sees your event details and answers within 24 hours. You will get an email either way. If they accept, the booking is confirmed and your thread with them stays on the booking, where our team can see it if you ever need us to.',
      },
      {
        question: 'How far in advance should I book?',
        answer:
          'Two to three weeks is comfortable for most events. Peak dates — summer Saturdays in the resort markets, and the weeks around the winter holidays — fill first, so give those a month or more. Providers set their own lead time, and it is shown on their profile.',
      },
      {
        question: 'Can I request multiple services for the same event?',
        answer:
          'Yes. A chef, a bartender and a service team for one evening are three bookings, each with its own provider and its own confirmation. Tell each of them who else is working the event — sharing one kitchen goes better when everyone knows in advance.',
      },
      {
        question: 'Can I request a specific provider?',
        answer:
          'Yes. Browse by category, open the profile, and send your request to that provider directly. If they are not free on your date, their profile will say so before you send anything.',
      },
      {
        question: 'Can I book services for a vacation rental?',
        answer:
          'Yes, and it is one of the most common bookings we see. Check with the property first — some rentals limit outdoor cooking or amplified music — and give the provider the address and any access instructions when you send the request.',
      },
      {
        question: 'Can I hire services for a corporate event?',
        answer:
          'Yes. The booking shows one itemised total with the service fee on its own line, which is the document most finance teams are actually asking for. Team dinners, offsites, client entertaining and holiday parties all book the same way a private event does.',
      },
    ],
  },
  {
    id: 'topic-payments',
    title: 'Payments & Pricing',
    summary: 'What you pay, when your card is charged, and how refunds work.',
    icon: ReceiptText,
    faqs: [
      {
        question: 'When is my card actually charged?',
        answer:
          'Your card is authorized when you send a booking request and charged only when the provider accepts. If they decline, or do not answer within the response window, the authorization is released and no charge ever settles.',
      },
      {
        question: 'What does Bachi cost me?',
        answer:
          'A 7% service fee is added to your booking total at checkout, shown as its own line on the itemised total before you pay. Providers pay a separate commission out of their payout — that never appears on your bill.',
      },
      {
        question: 'Who holds my money before the event?',
        answer:
          'Bachi does. The funds are held on the platform through your event. Once the job is complete you have 48 hours to report an issue; if nothing is raised, the payment is released to the provider.',
      },
      {
        question: 'Do you require a deposit?',
        answer:
          'There is no separate deposit to chase. The full booking total is authorized on your card when you send the request and captured when the provider accepts — so the money is committed without being spent twice.',
      },
      {
        question: 'How much do services cost?',
        answer:
          'Providers set their own rates and packages. As a guide, private chefs start around $95 per guest, hibachi around $75 per guest, bartenders around $75 an hour, DJs around $650 for a four-hour set, photographers around $480 an event, and waitstaff around $55 per server, per hour. Every package shows its own price, and the itemised total shows travel, the service fee and tax before you pay.',
      },
      {
        question: 'What if I need to cancel?',
        answer:
          'Every booking stores the cancellation schedule that applied on the day you booked, and your refund is calculated against that schedule — not against a policy changed later. The refund preview shows the exact figure before you confirm.',
      },
    ],
  },
  {
    id: 'topic-trust',
    title: 'Trust & Safety',
    summary: 'Vetting, insurance, and what happens when something goes wrong.',
    icon: ShieldCheck,
    faqs: [
      {
        question: 'Are providers vetted?',
        answer:
          'Every application is reviewed by our team before a profile goes live. Identity is verified, and categories that require insurance are checked against a current policy with the expiry tracked after approval. Nobody lists on Bachi by signing up alone.',
      },
      {
        question: 'What if the provider does not show up?',
        answer:
          'Report an issue on the booking. Our team reviews it before any payout is released to the provider, and works with you on a replacement or a refund.',
      },
      {
        question: 'Where do messages with my provider live?',
        answer:
          'On the booking. Keeping the thread on the platform means that if a guest count or a start time changes, what was agreed is on the record — and our team can read it without either side having to forward anything.',
      },
    ],
  },
  {
    id: 'topic-services',
    title: 'Services',
    summary: 'What each category covers and what to tell a provider up front.',
    icon: Sparkle,
    faqs: [
      {
        question: 'What services can I book through Bachi?',
        answer:
          'Private chefs, hibachi chefs, DJs, bartenders, photographers and waitstaff. Each category has its own page listing what is included, the occasions it is booked for, and what to think about before you send a request.',
      },
      {
        question: 'What areas do you serve?',
        answer:
          'New York City and the Hamptons are live. Martha’s Vineyard and Nantucket are coming next. Providers set their own service area, and it is shown on their profile — travel outside it is itemised on the booking rather than absorbed.',
      },
      {
        question: 'Can private chefs accommodate dietary restrictions?',
        answer:
          'Yes. Send allergies, intolerances and preferences with your request and the chef writes the menu around them rather than annotating one. Tell them about a severe allergy explicitly — cross-contamination changes how the whole kitchen is run, not just one plate.',
      },
      {
        question: 'Do bartenders provide the alcohol?',
        answer:
          'No. You buy the alcohol; your bartender serves it and can send a shopping list sized to your guest count. Mixers, garnish, ice, tools and glassware can be part of a package.',
      },
      {
        question: 'Does the DJ bring their own equipment?',
        answer:
          'Yes — decks, PA and dance-floor lighting are in the package unless it says otherwise, and setup and breakdown are inside the booked window. Tell them about the power situation and any building or town curfew, because both change what gets brought.',
      },
      {
        question: 'What space does a hibachi booking need?',
        answer:
          'Outdoor space or genuine ventilation. The grill is live fire, so a patio, deck, yard or open garage all work; an interior room with no extraction does not. The chef brings the grill and clears the cooking area afterwards.',
      },
      {
        question: 'When do I get my photos?',
        answer:
          'The delivery date is on the package and it is written onto the booking when it is confirmed — typically ten days to a few weeks, depending on the photographer. Compare it the way you compare the hours of coverage.',
      },
      {
        question: 'How many servers do I need?',
        answer:
          'About one per ten to twelve guests for a plated dinner, and fewer for a standing reception. Send the guest count and the service style and the lead server will size the team — you brief the lead, not the floor.',
      },
    ],
  },
  {
    id: 'topic-providers',
    title: 'For Providers',
    summary: 'Applying, commission, and when payouts reach your bank.',
    icon: ChefHat,
    faqs: [
      {
        question: 'How do I become a provider?',
        answer:
          'Apply from the provider page. Applications are reviewed by our team: we verify identity, check insurance where the category requires it, and look at your work. Listing is free — Bachi earns a commission on completed bookings and nothing before that.',
      },
      {
        question: 'When do providers get paid?',
        answer:
          'After the event. The funds are held through the booking, a 48-hour window for the customer to report an issue runs from completion, and the payout follows — about two to three days end to end, to the bank account on your provider profile.',
      },
      {
        question: 'What does it cost to list on Bachi?',
        answer:
          'Nothing to list and nothing to be listed. Bachi takes a commission out of the payout on completed bookings only — you set your own rates, packages and service area, and you keep the rest.',
      },
    ],
  },
];

/** "27 answers" in the banner is counted, not typed. */
export const HELP_FAQ_COUNT = HELP_TOPICS.reduce((total, topic) => total + topic.faqs.length, 0);
