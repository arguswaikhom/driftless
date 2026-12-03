# Decision log

Append-only. Newest at the bottom. "Owner" is the product owner; "proposal" means the AI proposed it and the owner has not objected.

| Date | Decision | Who | Why |
|---|---|---|---|
| 2026-11-29 | Product: a social media / distraction blocker, as a desktop browser extension for Chrome and Edge first | Owner | The only form that can remove parts of a site without special store approvals |
| 2026-11-29 | Working name: Driftless | Proposal | Owner asked the AI to pick; not yet a trademark check |
| 2026-11-29 | Open source (MIT), free, no payments in version 1 | Owner | Backs the "collects nothing" promise |
| 2026-11-29 | No account, no data collected, no network requests from the extension | Proposal | Trust is a gap in this category |
| 2026-11-29 | Day 1 blocks YouTube Shorts and Instagram Reels; feed hiding is added one site at a time; later sites are switched on by the user | Proposal | Address-based blocking is stable; opt-in sites avoid Chrome disabling the extension on update |
| 2026-11-29 | Public issue-filing is switched off | Proposal | Strangers must not be able to feed text to the agent |
| 2026-11-29 | Fable 5.2 orchestrates; Opus 5.5 writes code; Haiku 5.5 small jobs, Sonnet 5.5 when unsure | Owner | Preserve tokens |
| 2026-11-29 | Independent review by Codex on the owner's ChatGPT Plus plan; fresh-eyes opinions from ChatGPT and Gemini from time to time | Owner | A second view from outside |
| 2026-11-29 | Hands-on weekly sessions on the owner's computer first; automation after a few weeks | Owner | Working product and a self-improving routine first |
| 2026-11-29 | The owner is the named publisher, records the demo and posts in their own name; ads are funded and controlled by the owner | Owner | The agent cannot and should not do these |
| 2026-11-29 | Commits in this public repository use the owner's GitHub no-reply address | Proposal | Keeps the owner's personal email out of a public repository |
| 2026-11-29 | Block the Shorts feed address itself as well as individual Shorts | Proposal | Codex review: the feed address escaped the first version |
| 2026-11-29 | The block page stays reachable only from YouTube and Instagram; typed and other-site Shorts addresses are stopped by the script on YouTube, not at network level | Proposal, owner to confirm | Otherwise any website could detect that Driftless is installed |
| 2026-11-29 | The `last-approved` git tag marks the last state the owner approved; the forbidden-changes check compares against it | Proposal | So the check cannot be empty or self-approved |
| 2026-11-29 | Stage 0 evidence approved | Owner | — |
| 2026-11-29 | Playbook version 2: a Codex review on every ticket; hidden stories cover every way a person arrives; the forbidden-changes check runs from the `last-approved` tag, which moves only on owner approval | Owner | Approved both proposed routine changes; provisional until they have helped across several sessions |
| 2026-11-29 | Confirmed: the block page stays reachable only from YouTube and Instagram; typed and bookmarked Shorts and Reels addresses reach the site once before the block | Owner | No website can detect that Driftless is installed |
| 2026-11-29 | Shorts are hidden on YouTube (sections, thumbnails, the menu entry), not only blocked when opened | Owner | Owner's trial on the real YouTube: seeing the thumbnails defeats the purpose |
| 2026-11-29 | Session 2 builds: hide Shorts, block Reels, styled block page, review fixes and tidy-up. Deferred: the lock, the simplify pass, hardening the forbidden-changes check | Owner | Three to five small tickets per session |
| 2026-11-29 | A channel's Shorts tab and an Instagram profile's Reels tab stay reachable; single Shorts and Reels opened from them are blocked | Proposal | Same rule on both sites; the owner can overrule |
| 2026-11-29 | A Reel id directly after `/reel/` counts only from 6 characters | Proposal | The exact rule was too large for the browser; this keeps the profile of an account named "reel" reachable |
| 2026-12-03 | On YouTube a user should feel that Shorts do not exist at all. A channel's Shorts tab is hidden and its address is blocked (replaces the 2026-11-29 proposal to leave it alone) | Owner | Second real-site trial: Shorts entries were still visible on channel and history pages |
| 2026-12-03 | Session 2 changes and the 2026-12-03 follow-up approved after the owner checked the real YouTube: Shorts hidden and blocked everywhere seen, Instagram Reels pages blocked, designed block page. The `last-approved` tag moves to this state | Owner | Said "Yes, approve" |
| 2026-12-03 | Playbook version 3: look at the real site before writing page-dependent tickets and hidden checks, with an owner real-site checklist before approval; pin every blocked address with tests before tightening a blocking rule | Owner | Approved both proposed routine changes; provisional until they have helped across several sessions |
