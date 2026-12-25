# Privacy request procedure (draft)

For requests from a person about their own personal data: access, a copy (including in a common electronic format), correction, erasure, restriction, objection, and withdrawal of consent. Based on Federal Decree-Law No. 45 of 2021. The targets below are company targets proposed in the owner's legal review, not statutory deadlines.

## Targets
| Step | Target |
|---|---|
| Acknowledge the request | 2 business days |
| Resolve a routine request | 30 calendar days |
| Tell the person if more time is needed, and why | Before the 30 days run out |

## Steps
1. **Receive.** Requests come by email, WhatsApp or phone. Whoever receives one writes it down the same day: date, channel, what is asked, and the request reference if the person has one. Do not ask the person to explain why.
2. **Confirm identity.** Reply from the business mailbox to the email address stored on the request, or ask for the reference and one detail only the sender would know. Never ask for an identity document unless there is a real doubt, and delete it once checked.
3. **Find the data.** Look in: the request in D1 and its files in R2, the copy in the dashboard database, emails and WhatsApp messages, quotations and invoices. Note each place.
4. **Check what must be kept.** Keep, and do not erase, records needed for an order, an invoice or tax record, an open dispute or claim, or another legal duty. In D1 this is the `keep_reason` field (order, dispute, legal), which needs a logged reason.
5. **Act.**
   - Access or copy: send the data found, in a readable file. Leave out other people's data and internal notes that are not about the person.
   - Correction: correct it and say what changed.
   - Erasure: if nothing must be kept, log the erasure (who and why) and erase. In D1 the database refuses an erasure that is not logged, is partial, or is on a request that must be kept. Also delete the stored files from R2 and the dashboard copy, and delete or archive related emails and messages.
   - Restriction or objection: set a keep reason or mark the record so it is used only for the kept purpose.
   - Consent withdrawal: stop the processing that relied on consent. (No marketing exists today.)
6. **Reply** in the language the person used. If any part is refused because the law requires keeping a record or because the data is needed for a legal claim, say so and say which part.
7. **Record** the outcome in the privacy log (`privacy_log` in D1: action, who, reason). The log cannot be changed or deleted.
8. **Complaints.** If the person is not satisfied, tell them they can complain to the UAE Data Office.

## Who does what
The owners decide who handles privacy requests and who may approve an erasure. Until they do, any owner may handle a request, and an erasure needs a second owner to agree.
