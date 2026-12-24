# Animation specification
| Moment | Built with | Behaviour |
|---|---|---|
| Opening film | GSAP ScrollTrigger, CSS clip-path | `Film.tsx`. The logo's arrows arrive, then the scroll widens them until the photograph fills the screen. Later chapters wipe in along an arrow edge. Four buttons jump to a chapter, and tabbing into a chapter scrolls to it |
| End of the film | Scroll position | The two halves of the logo travel until their points touch and the diamond closes (`--join`); the services arrive in order |
| Headlines | CSS | `Rise.tsx`. Words rise in order on load; in the film the scroll drives them |
| Inner page opening | CSS | The blue arrow edge slides in once, 0.8 s |
| Rows | IntersectionObserver | `Reveal` brings headings and ruled rows in one after another, once |
| Brand line | Scroll position | Teal and blue arrows close in behind the words |
| Page change | CSS | `Curtain` in `Motion.tsx`. Two halves part, 0.6 s, never on first load, never blocks a click |
| Coverage panels | CSS | The photograph grows slightly under the pointer |
| Advisor | CSS clip-path | The answer opens along an arrow edge when a problem is picked |
| Final call | CSS | The two arrows close in once |
| Main buttons | CSS | Fill from the leading edge with an arrow point |
| Logo | CSS | Arrows meet, then the name arrives, once per load |
| Tagline | Scroll position | Words reach full colour in order |
| Scrolling | Lenis | Pointer devices only |
| Theme | View Transitions | Cross-fade |

Reduced motion, no script, or a screen under 500 px high: the film is five stacked panels with the same words and links, and nothing moves. There is no WebGL.
