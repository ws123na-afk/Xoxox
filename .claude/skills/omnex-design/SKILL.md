---
name: omnex-design
description: Visual, motion, copy and Arabic rules for the OMNEX public site. Use before changing any page, component, colour, animation or public text in this repository.
---
# OMNEX design
Read `docs/DESIGN_SYSTEM.md` and `docs/ANIMATION_SPECIFICATION.md` first. They hold the tokens and the motion list.

**The owners asked for:** modern, confident pages in their three logo colours, with real motion. **They rejected:** 3D trucks and toy models, neon or glowing "AI look", and small tweaks that change nothing visible.

1. Start from the logo's shape (two arrows, a diamond) or from a real product photograph. Do not add a second visual idea.
2. One strong motion per screen. It must follow the scroll or a click. Always provide the still version for reduced motion.
3. Blue is for actions, teal for the logo. Check contrast: 4.5 to 1 for text, 3 to 1 for headlines.
4. Copy: plain words, name the thing. Every string is `T(en, ar)`. No em dashes. Never invent stock, prices, customers, offices or dealerships.
5. Arabic: mirror photographs and wipes, use logical CSS, line height near 1.3 on headlines, keep words whole when animating.
6. Look at the result before finishing: English and Arabic, light and dark, 390, 820 and 1440 px, at rest and halfway through the film. Run the checks in `CLAUDE.md` and an axe scan.
