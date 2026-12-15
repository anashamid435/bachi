# Not tested

Everything here has not yet been run by hand and marked Passed. A line leaves this list only when the owner has run it by hand. Machine checks (a headless browser comparing the rebuild with https://bachi-wine.vercel.app) count as Not tested.

Started on Tuesday 15 December 2026 (Day 2). The owner's own copy of this file and `app-quality-rules.md`, due on Day 1, have not arrived yet; merge them in when they do.

If this list grows past 20 lines, stop new work for half a day and clear it (`docs/build-guide-45-days/99-risks-cuts-and-references.md`).

| Added | Day | Screen or area | Not run by hand | Why |
|---|---|---|---|---|
| 15 Dec | 1 | Website header, footer, static pages (`/`, `/how-it-works`, `/trust-safety`, `/help`, `/provider`) | Light and dark themes on a real phone and tablet, and at widths between 390 and 1440 px | Compared with the live site by machine at 1440 and 390 px only |
| 15 Dec | 1 | Calls to action (every pill with the round arrow) | The hover roll, keyboard focus ring and pressed state, by hand; 44 px tap targets on a touch screen | Measured by machine on desktop only |
| 15 Dec | 1 | Footer "Back to Top" | Appears only after scrolling one screen, and scrolls smoothly to the top, on a phone | Measured by machine only |
| 15 Dec | 1 | Cookie notice | Decline, Accept and Cookie settings remember the choice after a reload, in both themes | Layout measured by machine only |
| 15 Dec | 1 | Offline screen | The live site shows a full-page offline screen with beat pads; the rebuild shows the dialog the guide asks for | Waiting for the owner's choice |
| 15 Dec | 1 | Outage screen | Compared with the live site | The live API cannot be stopped from here |
