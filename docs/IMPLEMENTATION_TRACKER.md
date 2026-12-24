# Implementation tracker
Last updated 24 December 2026.
- Deployment: use Vercel’s production domain for metadata and sitemap links when no explicit site URL is configured.
- Public redesign: bilingual industrial showcase, VIN lookup, full-width navigation, sourcing terms and reordered division directory. Previous accessibility results predate this design.
## Done and tested
- 9 main pages, 6 division pages, 10 activity pages, 3 legal drafts, all in English and Arabic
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
