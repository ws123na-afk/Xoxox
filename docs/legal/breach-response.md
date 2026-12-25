# Personal data breach response (draft)

A breach is any loss, theft, unauthorised access, change or disclosure of personal data, including by mistake (for example a request file sent to the wrong person, a leaked dashboard password, or a supplier told a customer's contact details by error).

Federal Decree-Law No. 45 of 2021 (Article 9) requires notifying the UAE Data Office, and in some cases the people affected; the exact periods are left to executive regulations that were not found as issued on 25 December 2026. So report qualifying breaches without undue delay rather than waiting for a fixed deadline. The targets below are company targets from the owner's legal review.

| Step | Target |
|---|---|
| Tell an owner | Immediately on suspicion |
| Contain | Same day |
| Assess a confirmed breach | Within 24 hours |
| Decide on notification | Straight after the assessment |

## Steps
1. **Report.** Anyone who suspects a breach tells an owner at once, even if unsure. Do not delete evidence.
2. **Contain.** Depending on what happened: change passwords and sign out sessions, revoke API tokens and secrets (`wrangler secret put` with new values), switch off the affected feature (for example set `ASSISTANT_AI` to `off`), ask a wrong recipient to delete what they received.
3. **Assess.** Write down: what data, whose (customers, staff, suppliers), how many, since when, how it happened, whether it is still happening, and the likely harm to the people affected.
4. **Notify.** If the breach is likely to affect the privacy, confidentiality or security of the people's data, notify the UAE Data Office and, where the law requires, the people affected, in plain language, saying what happened, what data, what we did and what they can do. A lawyer should confirm the wording.
5. **Providers.** If a provider (see [processors.md](processors.md)) caused or reported the breach, ask for its incident report and keep it.
6. **Record.** Keep a breach record for every incident, notified or not: dates, facts, assessment, decision and reason, actions. Store it in `private/`.
7. **Learn.** Fix the cause and note the fix in `docs/IMPLEMENTATION_TRACKER.md` without personal details.
