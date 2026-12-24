# Design system
The site should read like a parts book, not a landing page. Tokens live in `src/app/globals.css`. Never hard-code a colour in a component (exceptions: the data plate, tyres and 3D callouts, which keep one look in both themes).
| Token | Platinum (default) | Dark switch and `.night` bands |
|---|---|---|
| bg | #F4F6F9 | #0A111E |
| surface | #FFFFFF | #101D30 |
| ink | #0A1322 | #F4F6F9 |
| metal | #5B6A80 | #C4CDD8 |
| accent | #247BFF | #247BFF |
| accent-fill (buttons, white text) | #1668EC | #1668EC |

- **Type:** Barlow for text, Barlow Semi Condensed 600 for headings: a family drawn from vehicle plates and road signs. IBM Plex Sans Arabic for Arabic. Geist only in the logo lockup. Classes `mega` (hero and page titles), `big`, `mid`.
- **Layout:** rules and tables, not cards. A 2px ink rule opens a list, hairlines divide it. `.tbl` becomes stacked rows on phones.
- **Blue means** action or the selected item. Nothing else is blue except the logo. Status uses good, warn and bad, always with a word.
- **Numbers:** a number on screen must point at something: a callout, a step, a tyre.
- **Copy:** cover the logo and read it. If a competitor could use the sentence, rewrite it.
- **Not used:** glass blur, glow, gradients, box grids, floating header, pills for plain text, icon chips, slogans as headlines.
- **Symbol:** `components/Mark.tsx`. Bars pass over the ring on the left and under it on the right. Same weave in 3D.
- **Figures.tsx:** the first set of line icons. Kept, no longer shown.

## References studied
Mobbin: Humble, T1 Energy, Atlas, Sigma, Sunday, In Common With, Klarna categories, Square search, Asana, Motion and Wrike lists. Baymard research on machinery and component sites: filters above the table, same attributes for every item, list layout on phones.
