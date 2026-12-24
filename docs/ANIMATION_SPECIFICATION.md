# Animation specification
| Moment | Built with | Behaviour |
|---|---|---|
| Mixer drives in | React Three Fiber | Procedural 8x4 mixer, wheels and drum turning. Replaced the logo animation |
| Scroll story | GSAP ScrollTrigger | Technology: tyres light up with their positions. Mobility: wheels and cab slide out. Industrial: drum and chute lift off. Then it is whole again |
| Metal | Procedural brushed texture, softbox environment | No image downloads |
| Explorer | R3F | The assembly comes apart once when it reaches the screen; slider and numbered parts list control it |
| Machine drawings | SVG | Lines draw once; hotspots select a category |
| Scrolling | Lenis | Pointer devices only |
| Menu | Motion | Short fade |
| Theme | View Transitions | Cross-fade |

Reduced motion: no 3D story, no smooth scroll, scenes stack as normal content. Without WebGL the flat symbol is shown. Canvases stop rendering off screen; pixel ratio is capped at 1.75.
Removed in the redesign: magnetic buttons, cursor glow on cards, word-by-word headlines, light sweep between pages.
Left out on purpose: custom cursor and background video (cost speed, add little), Rive, Lottie, Spline, Aceternity, Magic UI, React Bits (nothing needed them).
