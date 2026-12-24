# Implementation tracker
Last updated 24 December 2026.
- "Convergence" redesign: the owners' logo (board B) with the B icon, in navy #0B192F, blue #0077FF and teal #00B8A9. Home opens with a scroll film: the logo's two arrows are windows onto a product photograph and widen until it fills the screen, then three more chapters. Sora headings, light pages by default, photographs on the pages about goods, page changes that part like the logo.
- Removed at the owners' request: the 3D mixer story, parts explorer, tyre board, machine drawings with hotspots, 3D logo, and their unused text. Three.js and its React packages are gone, so pages load less code. All are recoverable from git before this change.
- Changed in existing code: header is clear over the film, arrows and icons dropped where they only decorated, menu trail and request form headings labelled correctly for screen readers, tagline words readable before they light up.
- Inner pages rebuilt: every page opens with a product photograph or a blue arrow edge that slides in, quote and contact included. Rows arrive one after another. Divisions and FAQ are ruled rows instead of cards. Industries have a picture panel that follows the row. Partners share one form with a choice (`#supplier` and `#distributor` still work). The parts page has its number search in the opening. The brand line is a full-width band whose arrows close with the scroll.
- Copy reviewed in both languages: closed services say "planned", promises we cannot support are gone, Arabic trade terms corrected. A 17 character chassis number typed on the home page now lands in the VIN field.
- Fixed after review by five agents: keyboard focus no longer lands on hidden film links, phones held sideways get the stacked version, buttons no longer turn brown when pressed, header readable with reduced motion and without script, share image is a 153 KB JPEG, static preview loads the public theme again. `'wasm-unsafe-eval'` left the Content Security Policy, and unused code, `@gsap/react` and `tyres.ts` are gone.
- Also fixed: a blue flash while the home page loaded, header unreadable partway through the first phone scroll, Arabic company name cut off in the footer, Activities menu short of the edges on wide screens, page locked after turning a tablet with the menu open, focus leaving the open phone menu or hiding behind the header, and forms that were blank without JavaScript (they now say so). Phones load smaller photographs (`-m.webp`) and the first one is preloaded.
- Accessibility scan (axe) on the new design: 58 pages, English desktop light and Arabic phone dark, no overflow or script errors. Its one real finding, pale text on the blue chapter, is fixed. The scanner also flags the active "Activities" menu item because it cannot see the navy behind the clear header; that pair passes.
- Company establishment module, dashboard: readiness by area, 30-day roadmap, setup items, daily and weekly reports built from the change history. Rules in `0004_establishment.sql`: an item closes only with evidence, finished dependencies and confirmation by one or both other shareholders; changed evidence cancels earlier confirmations; a document used as evidence cannot be removed. The company's own list is `private/establishment.sql`, never committed, loaded by the local database when present. Tested with three seats in a browser and in `tests/rules.test.ts`. Not live: the hosted dashboard still has no database.
- Changed in existing dashboard code for it: links to setup items in the calendar, overview and activity history, form boxes no longer stretch beside a neighbour with help text, category "Legal or ownership" now reads "Legal and ownership".
- Home and "What we cover" show four needs (`areas` in `src/content/services.ts`) instead of the ten licence activities. The activity pages and the exact licence names are unchanged. The division index was removed from that page; division pages stay and are linked from each service.
- Consultancy advisor (`src/content/advisor.ts`): pick a problem, see the first step and the deliverables, continue to a request.
- Search: titles and descriptions per page in `src/content/seo.ts`, breadcrumb, service, article and organisation data, four bilingual guides in `src/content/guides.ts`. Set `GOOGLE_SITE_VERIFICATION` on the host to confirm ownership in Search Console.
- The two halves of the logo meet at the end of the film.
- Public wording follows the owners' answers: the company is licensed, Tyre Pulse and EasyVoiceQuote are live, LoadPulse and ANUM360 OS are in preparation.
- Deployment: use Vercel’s production domain for metadata and sitemap links when no explicit site URL is configured.
- Public redesign: bilingual industrial showcase, VIN lookup, full-width navigation, sourcing terms and reordered division directory. Previous accessibility results predate this design.
- Activities upgrade: the site now follows the ten activities on the licence application. New pages: IT consultancy, AI development, specialized design, electronic devices wholesale. Renamed with the same address: web portals and websites, software publishing and SaaS.
- New interface: grouped Activities menu, activity list with drawing board, activity index, redesigned activity pages, two track "How it works", two step request form that knows the activity and asks for the country. Requests carry the activity in `category` and four new kinds; no migration needed.
- Fixed: mixer story text sat 70 px low under reduced motion, repeated field ids on the partners page, empty parts explorer when 3D is unavailable, numbered hero slides with no labels.
- Market wording: the site now takes enquiries from any country and confirms each one, instead of naming the Gulf only.
- Inner pages: parts, software, industries, about, partners and division pages share one dark opening and ruled rows instead of card grids. Industries no longer point to GPS and tyre pressure hardware, which is still closed. Pages about projects end with "Describe the job" instead of the part number box.
- Request form: part details survive a change of topic, typed text survives a language switch (kept in the tab for that one load, files excluded), a number sent from the hero opens with the topics folded, and focus lands clear of the header.
- Phone: steady hero height between tabs, menu opens below the header, parts explorer stays inside its panel at 360 px, whole blueprint visible, larger tap areas in the footer and on activity links. Tyre buttons remain narrower than 44 px on phones; the ones that need attention are also listed full size below the drawing.
- Accessibility scan (axe, WCAG 2.0 to 2.2 AA rules) on 24 December: 11 pages in English and Arabic, desktop light and phone dark, 44 views, no violations.
- Cloudflare storage, not deployed yet: public requests and catalogue search use D1 (`cloudflare/migrations`, tests in `tests/cloudflare.test.ts`), files use R2, alerts use Email Routing. Existing behaviour changed: /login explains when the dashboard is not connected, and all production pages now send a Content Security Policy and Cross-Origin-Opener-Policy. Open: port the dashboard to D1, Workers AI helper.
- Cloudflare Workers support, not deployed yet: on Workers each database transaction opens its own connection and the request limit reads Cloudflare's visitor address. Pages, catalogue search, form save and the request limit were tested in the local Workers runtime against Postgres.
## Done and tested
- 9 main pages, 6 division pages, 14 activity and service pages, 3 legal drafts, all in English and Arabic
- Quotation, supplier, distributor and contact forms, saved to the database with attachments
- Dashboard: overview, tasks, roadmap, decisions, meetings, projects, requests, customers, pipeline, quotations, subscriptions, marketing, suppliers, parts, purchase orders, ledger, contributions, profit and loss, compliance, risks, documents, calendar, report, activity, settings
- Redesign after the Mobbin review: Barlow type, platinum default with a dark switch, part number search in the hero, division index, numbered exploded view, tyre board, data plate guide, category table with filter, grades table, real tables in the dashboard
- Accessibility scan (axe, WCAG 2.2 AA rules): 48 page views, English, Arabic, dark, phone, no failures
- Full rebuild to the landing-page-design skill: new hero, benefits, tagline, three steps, FAQ with search markup, final call, floating menu, share image, 3D mixer story
## Built, not tested
- Supabase sign-in, Supabase storage, Resend email: need real accounts
- Lighthouse scores on a real host and phone
## Not built
- Two-factor enrolment and password reset screens
- Customer and supplier portals, RFQ tracking, tickets, warranty claims
- Sales orders, shipments, invoices, quotation PDFs
- Automatic reminder emails (reminders show on the overview and calendar)
- AI assistant and photo identification
- Careers and Insights pages: no content exists yet
- Arabic dashboard
