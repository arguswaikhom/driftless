# Status

*Rewritten at the end of every session. Last updated: 2026-11-29.*

## Where things stand

- **Stage 0 (set-up) is done and approved by the owner (2026-11-29).** See [journal/2026-11-29.md](journal/2026-11-29.md).
- The extension blocks YouTube Shorts on Chrome and Edge builds: direct links, links on other sites, new tabs, the feed address and in-site navigation. Everything else on YouTube is untouched.
- The block page is plain. No settings, no lock, no Instagram Reels yet.
- Checks: 28 unit and 24 browser tests, the forbidden-changes check, 4 hidden acceptance checks, all passing.
- Not listed on any store. No users.
- The `last-approved` tag marks the state the owner approved on 2026-11-29 (Shorts blocking included).

## Waiting on the owner

1. Confirm or change: the block page stays reachable only from YouTube and Instagram, so typed Shorts addresses are stopped a moment after loading starts. The alternative stops them earlier but lets any website detect Driftless. Currently the private option.
2. Try the extension in your own browser against the real YouTube (it has only been tested against a stand-in).

## Next (stage 1)

1. The carried-over tickets in the journal.
2. Instagram Reels blocking.
3. The lock (switching off takes effort and a wait).
4. A styled block page.

## Stages

0 set-up · 1 build version 1 · 2 store launch · 3 weekly improvement · 4 automation
