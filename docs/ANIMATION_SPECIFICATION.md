# Animation specification
| Moment | Built with | Behaviour |
|---|---|---|
| Opening film | GSAP ScrollTrigger, CSS clip-path | `Film.tsx`. The logo's arrows arrive, then the scroll widens them until the photograph fills the screen, while the page behind them turns navy. Later chapters wipe in along an arrow edge. Four buttons jump to a chapter, and tabbing into a chapter scrolls to it |
| End of the film | Scroll position | The two halves of the logo travel until their points touch and the diamond closes (`--join`); the services arrive in order |
| Headlines | CSS | `Rise.tsx`. Words rise in order on load; in the film the scroll drives them |
| Inner page opening | CSS | The blue arrow edge slides in once, 0.8 s |
| Rows | IntersectionObserver | `Reveal` brings headings and ruled rows in one after another, once |
| Brand line | Scroll position | Teal and blue arrows close in behind the words |
| Page change | CSS | `Curtain` in `Motion.tsx`. Two halves part, 0.6 s, never on first load, never blocks a click |
| Coverage panels | CSS `animation-timeline: view()` | Each panel opens along an arrow edge as it scrolls in, the photograph drifts, the logo halves close. Browsers without support show the finished panel |
| Dashboard readiness | CSS | `Join` in `ui.tsx`. The logo halves sit as far apart as the work left, and close when an item is confirmed |
| Dashboard pages | CSS | Panels arrive once in 0.4 s, area blocks and timeline bars draw in once |
| Sidebar | CSS | The blue arrow behind the current page wipes in |
| Services opening | CSS, `ServiceGate.tsx` | Four panels shaped like the logo's arrows sweep in and lock together, 1 s. One is always open; pointing, tapping or keyboard focus opens another. On a phone they are stacked bands with a downward point |
| What to send | CSS, `SendGuide.tsx` | Pick a service by its large name: its drawing draws itself and the three things we need arrive as arrows |
| About | `Scrub` | The two sides of the company close as the visitor scrolls |
| How it works | `Scrub` with `pin` | On wide screens the stage changes at each third of the scroll. Elsewhere each step carries its own picture |
| Industries | IntersectionObserver | The picture changes with the row at the middle of the screen |
| World map | `Scrub` | Lines leave the UAE one after another as the section scrolls in, each ending in the logo's arrow point. They show directions, not offices, and nothing is labelled. Never mirrored in Arabic |
| Services, pointing at a row | CSS, `ServiceGate.tsx` | The panel's picture changes to that service: its photograph fades in. Keyboard focus does the same. Touch screens keep the area's picture |
| Menu items | CSS | A line with an arrow point grows under the word. The open menu wipes down, and the pointed item steps forward as an arrow arrives |
| Service details | IntersectionObserver | `Reveal` brings the list of what is included in one row after another |
| Advisor | CSS clip-path | The answer opens along an arrow edge when a problem is picked |
| Final call | CSS | The two arrows close in once |
| Main buttons | CSS | Fill from the leading edge with an arrow point |
| Logo | CSS | Arrows meet, then the name arrives, once per load |
| Tagline | Scroll position | Words reach full colour in order |
| Scrolling | Lenis | Pointer devices only |
| Theme | View Transitions | Cross-fade |

Reduced motion, no script, or a screen under 500 px high: the film is five stacked panels with the same words and links, and nothing moves. There is no WebGL.
