# Status

*Rewritten at the end of every session. Last updated: 2026-11-29.*

## Where things stand

- **Stage 0 (set-up) is built and reviewed; awaiting the owner's approval of the evidence.** See [journal/2026-11-29.md](journal/2026-11-29.md).
- The extension blocks YouTube Shorts on Chrome and Edge builds: direct links, links on other sites, new tabs, the feed address and in-site navigation. Everything else on YouTube is untouched.
- The block page is plain. No settings, no lock, no Instagram Reels yet.
- Checks: 28 unit and 24 browser tests, the forbidden-changes check, 4 hidden acceptance checks, all passing.
- Not listed on any store. No users.
- The `last-approved` tag is at 37c25ce (before Shorts blocking). It moves when the owner approves.

## Waiting on the owner

1. Approve or reject the stage 0 evidence.
2. Approve or reject the two proposed playbook changes (bottom of [PLAYBOOK.md](PLAYBOOK.md)).
3. Decide: keep the block page reachable only from YouTube and Instagram (typed Shorts addresses are stopped a moment after loading starts), or stop them earlier at the cost of any website being able to detect Driftless.

## Next (stage 1)

1. The carried-over tickets in the journal.
2. Instagram Reels blocking.
3. The lock (switching off takes effort and a wait).
4. A styled block page.

## Stages

0 set-up · 1 build version 1 · 2 store launch · 3 weekly improvement · 4 automation
