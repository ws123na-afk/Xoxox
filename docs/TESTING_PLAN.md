# Testing plan
`npm test` runs 14 tests on a real Postgres engine: access for strangers and visitors, no deletes, voting, approvals, spending limit, task completion, suppliers, purchase orders, contributions, catalogue, audit.
Checked in a browser before each release: form errors, disguised file refused, cross-site post refused, attachment privacy, three sign-ins, approval by a second person, three-vote decision, every dashboard screen, phone width, Arabic, light theme, reduced motion.
An axe scan of every public page runs with no failures.
Still needed: screen reader pass, real phones, load test of the enquiry endpoint, restore test.
