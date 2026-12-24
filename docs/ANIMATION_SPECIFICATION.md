# Animation specification
| Moment | Built with | Behaviour |
|---|---|---|
| Opening | React Three Fiber | Three metal elements fly in and lock into the symbol in 2.6 s. Headline is readable from the first paint |
| Scroll story | GSAP ScrollTrigger | Symbol separates; one element fronts Technology, Mobility, Industrial; it reassembles |
| Light | GLSL, point light | Highlight on the metal follows the cursor |
| Metal | Procedural brushed texture, softbox environment | No image downloads |
| Explorer | R3F | The assembly comes apart once when it reaches the screen; slider and numbered parts list control it |
| Machine drawings | SVG | Lines draw once; hotspots select a category |
| Scrolling | Lenis | Pointer devices only |
| Menu | Motion | Short fade |
| Theme | View Transitions | Cross-fade |

Reduced motion: no 3D story, no smooth scroll, scenes stack as normal content. Without WebGL the flat symbol is shown. Canvases stop rendering off screen; pixel ratio is capped at 1.75.
Removed in the redesign: magnetic buttons, cursor glow on cards, word-by-word headlines, light sweep between pages.
Left out on purpose: custom cursor and background video (cost speed, add little), Rive, Lottie, Spline, Aceternity, Magic UI, React Bits (nothing needed them).
