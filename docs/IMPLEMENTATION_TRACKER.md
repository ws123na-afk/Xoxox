# Implementation tracker
Last updated 24 December 2026.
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
