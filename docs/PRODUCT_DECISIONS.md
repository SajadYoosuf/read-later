# Read Later — MVP Product Decisions

**Decision date:** 14 December 2026  
**Status:** MVP scope to build

## Product in one sentence

Read Later is a personal inbox for links that helps someone choose one useful thing to read, watch, or listen to in the time they have.

## The user problem

People discover more useful content than they can consume in the moment. Links saved across chats, browser bookmarks, and social apps get buried, and the user has to remember what they wanted to return to. The product should make capture quick and the next choice obvious.

## MVP promise

**Save it now. Find something that fits your time later.**

The product is a queue and picker, not a reader, player, calendar, or research manager. Content stays on its original platform; Read Later stores the link and the small amount of information needed to choose it.

## MVP scope

1. **Capture a link:** make sharing from another app the preferred mobile path. After Read Later is installed, users should be able to choose it from the system share sheet wherever the browser and operating system support incoming PWA shares. Accept the shared URL and title/text when supplied, then open a quick-save screen. Keep paste as a fallback. Show the detected source and let the user correct the title. Do not promise that Read Later appears in every app's share list on every device: share-target support depends on the OS/browser, and the PWA must be installed. In particular, iOS Safari can share out to other apps but currently does not expose installed PWAs as incoming share targets; provide copy-link/paste and a clear add-to-home-screen path there. [MDN: share_target](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target) [Chrome: receiving shared data](https://developer.chrome.com/docs/capabilities/web-apis/web-share-target)
2. **Describe it quickly:** choose Read, Watch, or Listen; set an estimated duration; optionally choose one topic and add a short note. Keep optional fields optional and use sensible defaults.
3. **Pick for available time:** enter any number of minutes (quick choices such as 5, 10, 15, 20, 30, and 60 are shortcuts). Show saved items whose estimates fit, ordered by best fit. Offer a clear “show all that fit” list and an empty state when nothing fits.
4. **Keep a simple queue:** show saved items newest first, with search and basic type filtering. Opening an item takes the user to its original source.
5. **Record completion:** one action marks an item complete. Keep completed items accessible, but out of the default active queue and picker. Show a small completed count for this week; no charts, streaks, or productivity scoring.
6. **Sync across devices:** signed-in users see the same queue and completion state on their devices.

## Explicitly out of the MVP

- Scheduled date/time reminders and push notifications. The current preference toggle cannot deliver notifications; real delivery requires permission handling and a reliable server-side scheduler. Revisit after validating the picker.
- Calendar views, recurring availability, user-defined free-time routines, and onboarding questionnaires.
- Partial progress, reading inside the app, playback, highlights, social features, and extensive analytics.
- Mandatory topic classification, custom category management, complex priority scores, and recommendation algorithms.
- Full-content scraping, transcript extraction, and guaranteed metadata from every platform. Metadata enrichment is best-effort and must fall back to an editable title and duration.

## Core screens

### 1. Home — “What fits right now?”

- A prominent available-time input with quick duration chips.
- Optional Read / Watch / Listen filter, defaulting to All.
- Up to three best-fit active items, each showing title, source, type, and estimate.
- One-tap **Open** and **Done** actions.
- A link to the full matching list/queue and a compact “completed this week” count.
- If no item fits, say so plainly and let the user increase the time or save a link.

### 2. Save link — short form or sheet

- URL, title, Read/Watch/Listen, estimate.
- Topic and note are optional and secondary.
- Save immediately; do not ask about reminders or availability during capture.
- Duplicate links return the user to the existing item.
- After saving, keep the form surface open and change it to a clear Saved confirmation with the item summary and an explicit close/done action. Do not rely only on a short-lived toast.

### 3. Queue — saved items

- Active items first, newest saved first; search and a single content-type filter.
- Each item can be opened or marked done.
- A simple Completed view/list allows undo or reopening an item.

### 4. Profile

- Replace Settings with a Profile screen showing the user's name and email, Change password for email/password accounts, Install app/help, and Sign out.
- On desktop, link to Profile and keep Sign out visible in the sidebar footer. On phone/tablet, open Profile from the header avatar; keep it out of bottom navigation.
- No onboarding is required to reach the picker. A first-run screen may explain the single core loop and offer “Add a link” / “I’ll do this later.”

On phone and tablet, keep Home and Queue in the bottom navigation and make Add a separate centered docked plus/link action that opens the Save Link bottom sheet. Add is a capture action, not a navigation tab. On desktop web, the sidebar contains Home and Queue and links to Profile in its footer, with a separate visible Sign out action. Place Add link in the page content/header, never in the sidebar. In an empty Queue, include a paste-link field that opens the Save Link modal with the URL prefilled. After save, the modal/sheet changes to a Saved confirmation state and waits for the user's explicit close/done action. Keep behavior and hierarchy consistent across form factors.

To make installation discoverable across mobile, tablet, and desktop without a persistent banner, show a platform-aware Install app popup on the first authenticated app opening. Do not repeat the popup after dismissal or installation on that device. Keep Install app/help on Profile. Use the native install prompt where available; otherwise show platform-specific steps and explain any share-target limitations. Dismissal is device-local.

## Main user flow

```text
Find something elsewhere
        ↓
Share or paste link → quick save
        ↓
Open Read Later → enter available minutes
        ↓
Choose a fitting item → read/watch/listen on source
        ↓
Mark done → see a small completion count
```

## Product rules

- Time available is user-entered at the moment; stored availability schedules are not needed to pick content.
- A duration is an estimate, not a commitment. Never imply that an item is guaranteed to finish within that time.
- Best fit means the longest estimated item that fits, with recent saves as the tie-breaker. Avoid opaque personalization in the MVP.
- An item without a duration can use a 10-minute default, visibly editable at capture.
- Topic is useful for later filtering, but capture must remain quick; it is optional.
- Completion means the user says they are done. Do not infer it from opening an external link.
- The app links out to source platforms and does not promise a unified reading or playback experience.

## Link metadata availability

Prefer a server-side fetch of the shared page's public preview metadata (`og:title`, `og:description`, `og:image`, Twitter card tags, and HTML `<title>`), with strict URL validation, timeouts, response-size limits, and a user-editable fallback. This is ordinary link-preview metadata extraction, not crawling article bodies. Fetch from the server because browsers commonly block cross-origin page reads; respect each platform's access rules and stop on blocks instead of trying to evade them. Open Graph is a widely used convention, but publishers choose what they expose and pages can be private, login-walled, or generated dynamically. [Open Graph protocol](https://ogp.me/) [Meta's sharing guide](https://developers.facebook.com/docs/sharing/webmasters/)

| Source | Practical MVP metadata route | What to expect |
| --- | --- | --- |
| General blogs, journals, news, and most public websites | Read public Open Graph / Twitter card / HTML title tags | Often enough for a title and preview image; no guarantee of completeness or accuracy. |
| YouTube | YouTube Data API `videos.list` for public video details | Official API can provide title and duration. It needs a Google Cloud project/API key and is quota-limited. [API overview](https://developers.google.com/youtube/data) [Video fields](https://developers.google.com/youtube/data/reference/rest/v3/videos) |
| X | Best-effort public page tags or X's oEmbed endpoint | oEmbed returns embed HTML for supported public posts, not a stable general-purpose metadata contract. Structured X API lookup requires API access and authorization. [X API](https://developer.x.com/apitools/api?endpoint=%2F2%2Ftweets&method=get) |
| LinkedIn | Best-effort page tags when publicly available | Reading member posts through LinkedIn's official API uses restricted permissions and approval; don't make it a dependency. [LinkedIn access](https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access) |
| Instagram, Facebook, Threads | Public page tags or Meta's oEmbed endpoints for eligible public posts | Meta documents tokenless oEmbed for public content, with request limits; private/login-only items and richer fields are not guaranteed. [Meta oEmbed](https://developers.facebook.com/docs/graph-api/reference/oembed-post) [Instagram oEmbed](https://developers.facebook.com/docs/graph-api/reference/instagram-oembed/) |
| Reddit | Best-effort public page tags; official Data API only if a later feature needs it | API use requires following Reddit's terms and access rules; Reddit says automated scraping outside permitted access is prohibited. [Reddit Data API Terms](https://redditinc.com/policies/data-api-terms) |
| Medium | Best-effort public page tags | No dependable official public read API is documented for arbitrary article lookup; use page metadata where accessible and allow edits. |

**Decision:** for the first capture experience, resolve source domain for every valid link, try standard page metadata for the title, and let the user edit it. Add YouTube duration lookup as the first provider-specific enhancement because duration directly improves the time picker. Keep estimated reading/listening time user-editable; don't infer it from title or category. Treat platform-specific metadata as an enhancement, not an eligibility gate.

## Build order

1. Align navigation and Home around the available-time picker; remove preference-heavy onboarding from the critical path.
2. Make capture fast and consistent from Home and Queue; show source domain and make estimate easy to edit.
3. Complete the active queue lifecycle: active, done, undo/reopen, and weekly completion count.
4. Add PWA share-target capture where supported, with a tested paste fallback on unsupported devices, and verify cross-device saved-item sync.
5. Validate whether people use the picker repeatedly. Only then consider reminders, richer metadata, or deeper organization.

## MVP success signal

The primary signal is whether people return to choose and complete saved items. Track saves, picker use, opens, and completions; judge the MVP by repeat picker use and completed items, not by queue size alone.

## Current product tradeoffs

- Platform is represented by the source domain and does not need a manually maintained platform catalog.
- A free-time prompt is more flexible and lower effort than preconfiguring schedules or availability slots.
- Category is optional metadata, not a gate or a recommendation score.
- Push alerts are deferred until delivery is real and dependable; an in-app scheduled list alone does not solve the notification promise.
- Keep analytics to a useful weekly count until people demonstrate a need for more.
