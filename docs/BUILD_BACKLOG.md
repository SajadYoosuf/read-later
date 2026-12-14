# Read Later — MVP Build Backlog

**Purpose:** implementation-ready tasks for the MVP defined in [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md).  
**Stack today:** React + TypeScript + Vite, Supabase Auth/Postgres, installable PWA. Supabase and Google sign-in are already configured.  
**Product surface:** one responsive web app, used in browser or installed as a PWA. “Desktop,” “tablet,” and “mobile” are responsive layouts, not separate apps.

## MVP definition of done

- A signed-in user can save a link, change its title/type/estimated minutes, and find it later.
- On Home, the user can enter any available duration and get active items that fit, best fit first.
- The user can open a source link and mark an item done; they can undo completion.
- The queue can search and filter active/completed items by content type.
- Completion count for the current week is visible and correct in the user's local week.
- Items sync across signed-in devices under the existing Supabase RLS policies.
- Installed supported PWAs can receive a shared link and open the quick-save flow. Unsupported devices have an obvious paste flow.
- Layout works with phone/tablet bottom navigation and desktop sidebar; no horizontal overflow or obscured content.

## Responsive behavior and navigation

Use a single responsive component system and data flow. Do not create separate mobile and desktop implementations.

| Form factor | Navigation | Layout behavior |
| --- | --- | --- |
| Phone | Fixed bottom bar: Home and Queue. A separate centered, docked Add link button sits over/within the bar and opens the Save Link bottom sheet. Header profile control opens the Profile screen. | Single column, full-width cards, bottom sheet with safe-area padding and keyboard-aware scrolling. |
| Tablet | Fixed bottom bar: Home and Queue. A separate centered, docked Add link button opens the Save Link bottom sheet. Header profile control opens the Profile screen. | More breathing room; Home recommendations can use a two-column card grid when content width allows. Queue remains a readable single list. |
| Desktop/laptop | Fixed left sidebar: Home and Queue. Sidebar footer has a Profile link and a visible Sign out action. Add link is not a sidebar item. | Centered content with a comfortable max width. Put Add link in the page content/header; in the empty Queue state, show a paste-link field and save action. The shared form opens as a modal dialog. |

Use viewport and input capability together where needed so touch tablets retain bottom navigation even in landscape. Validate at **390×844**, **768×1024**, **1180×820 touch/tablet**, and **1440×900 pointer/desktop**. Keep keyboard focus, hover, and touch states equivalent. The app should never hide required controls behind a hover-only menu.

### Navigation destinations

- **Home:** picker and recommendations.
- **Queue:** active and completed lists.
- **Add:** on phone/tablet, a distinct centered docked plus/link button opens the shared Save Link bottom sheet from any screen. It is not a third bottom-navigation destination. On desktop, place Add link in the main content/header, never in the sidebar; it opens the shared Save Link modal dialog. The empty Queue state also provides a paste-link field that opens the same dialog with the URL filled in.
- **Profile:** replace Settings with a Profile screen showing the user's name and email, Change password, Install app/help, and Sign out. Do not show notification or preference controls.

## Screen stories and tasks

### Story 0 — Signed-in shell and responsive navigation

**As a signed-in user, I want the same simple destinations on every device, so I can quickly reach my picker or saved queue.**

Tasks:

- [ ] Replace page-specific shell duplication with one authenticated app shell and shared header.
- [ ] Add responsive navigation: desktop sidebar; phone/tablet fixed bottom bar with Home and Queue only.
- [ ] Add a separate centered docked plus/link action for phone/tablet; style it as the primary capture action without making it part of the Home/Queue tab selection.
- [ ] Open the shared Save Link form as a bottom sheet from the docked action; support keyboard-aware scrolling, close/back behavior, and device safe areas.
- [ ] Keep desktop sidebar navigation limited to Home and Queue; do not add Settings or Add link as navigation items.
- [ ] Add a desktop sidebar footer with a Profile destination and a separate, visible Sign out action.
- [ ] Place the desktop Add link action in the main page content/header. On an empty Queue, show a paste-link field and Save link action in the empty-state content; it should open the shared modal with the pasted URL prefilled.
- [ ] On phone/tablet, keep a compact profile control in the header that opens the Profile screen; do not add Profile to the bottom navigation.
- [ ] Make active route, keyboard focus, selected state, and accessible names clear.
- [ ] Keep main content clear of fixed navigation and device safe areas.
- [ ] Remove onboarding questions about custom free-time slots/categories from the critical path. Existing account setup should not block entry to Home.
- [ ] Remove the persistent install banner from the primary workflow.
- [ ] On the first authenticated app opening, show a platform-aware install popup on mobile, tablet, or desktop, unless the app is already installed or the prompt was dismissed on that device. Explain the benefit as quick daily access and easier return to saved content.
- [ ] Do not interrupt the save form's Saved confirmation or appear on every visit. Provide **Install app** and **Not now** actions; persist dismissal per device and suppress the popup after `appinstalled`/standalone detection.
- [ ] Keep a persistent Install app action on Profile for users who dismiss the popup or discover installation later.
- [ ] Use the native install prompt where available; otherwise show concise device-specific instructions for Android, iOS/iPadOS Safari (Add to Home Screen), and desktop browsers. Explain when direct share-sheet receiving is not supported on that device.

Acceptance:

- Home and Queue are reachable with one tap from any authenticated screen; the centered Add action opens capture with one tap.
- Add is visually distinct from the selected Home/Queue navigation state and never appears as a third tab.
- Desktop sidebar contains destinations only; desktop Add link is visible in the main content area, including the empty Queue state.
- Profile is reachable from the desktop sidebar footer and small-screen header without taking space in primary navigation; desktop Sign out is visible in the sidebar footer.
- Eligible first-time users see one install popup on app opening across mobile/tablet/desktop; dismissal or installation suppresses repeat prompts on that device.
- Users can always reopen install help from Profile.
- Navigation and account actions are consistent on Home, Queue, empty states, and dialogs.

Tests:

- Component tests for Home/Queue selection, centered Add action, bottom-sheet open/close, desktop content-area Add action, empty Queue URL handoff to modal, Profile navigation, install popup timing/platform copy/eligibility/dismissal, change-password flow, and sign out callback.
- Responsive browser checks at the four agreed viewports; verify bottom navigation on touch tablet and sidebar on desktop.
- Keyboard-only check: tab order follows visual order; enter/space activates destinations; focus is not obscured by fixed bars.

### Story 0A — Test foundation

**As a builder, I want a repeatable test setup before changing core flows, so regressions are caught while screens are simplified.**

Tasks:

- [ ] Add a unit/component test runner compatible with Vite and React, DOM testing utilities, and a test script in `package.json`.
- [ ] Add a browser end-to-end runner for the sign-in-to-completion flow and responsive viewport checks.
- [ ] Add deterministic Supabase test configuration or a documented isolated test project; never run destructive test fixtures against production data.
- [ ] Add fixtures for active/completed items and mock the Supabase client for component tests.
- [ ] Document how to run unit, component, integration, and browser suites locally and in CI.

Acceptance:

- A new contributor can run the test suites from documented commands.
- Test runs do not require production credentials or mutate production data.

Tests:

- Verify the empty test suite and one sample unit/component/E2E test pass in local and CI configuration.

### Story 1 — Home: choose something that fits

**As a user with a short break, I want to enter my available time and see the best matching saved items.**

Tasks:

- [ ] Replace preset-only duration selection with a numeric minutes input plus quick chips (5, 10, 15, 20, 30, 60).
- [ ] Validate positive whole minutes and allow any practical value; do not cap users at preset chips.
- [ ] Add optional All / Read / Watch / Listen filter; default to All.
- [ ] Filter to active items with `estimated_minutes <= available_minutes`.
- [ ] Sort by longest duration that fits, then newest saved first. Limit the Home preview to three items.
- [ ] Show title, source domain, type, estimate, Open action, and Done action on each recommendation.
- [ ] Add **See all that fit** to Queue with duration and type filters carried over.
- [ ] Show a useful no-match state with actions to increase time, clear type filter, or Add link.
- [ ] Show compact completed-this-week count, including zero state.
- [ ] Remove scheduled/upcoming reminders from Home while push delivery is deferred.

Acceptance:

- Given 8, 15, and 25 minute items and 20 minutes available, show 15 then 8; omit 25.
- Given equal estimates, show the more recently saved item first.
- Completed items never appear in Home recommendations.
- With invalid/empty duration, show inline validation and no misleading results.

Tests:

- Unit tests for fit filtering, content-type filtering, best-fit sorting, tie-break, and completion exclusion.
- Component tests for custom duration, quick chips, filter states, no-match state, and See all that fit.
- Test route handoff to Queue keeps the matching duration/type filters.

### Story 2 — Save Link: quick capture and correction

**As a user, I want to save a link in a few seconds and correct its details, so I can return to it later.**

Tasks:

- [ ] Make one shared Save Link form available from the phone/tablet docked Add action, desktop content-area Add action/empty-state URL field, and incoming shares.
- [ ] Fields: URL, editable title, Read/Watch/Listen, estimated minutes. Topic and note are secondary optional fields.
- [ ] Default content type to Read, estimate to 10 minutes, and topic to unset (or an explicit neutral value).
- [ ] Validate only HTTP/HTTPS URLs; normalize host casing and whitespace; do not strip query parameters that could be needed to open the content.
- [ ] Detect and display the source domain. Let the user edit title and type before saving.
- [ ] Save through Supabase using the signed-in user's client and existing RLS. Handle duplicate URL/unique constraint gracefully and offer **Open saved item**.
- [ ] Show loading, success, duplicate, network, and validation states. Prevent double submission.
- [ ] On successful save, refresh queue data and transition the still-open sheet/modal into a clear Saved confirmation state. Show the saved title, source, and estimate plus explicit Done/Close and optional Save another actions; do not close automatically or rely on a transient toast alone.
- [ ] On phone/tablet, render as a bottom sheet with a clear close/back action, safe-area spacing, and keyboard-aware scroll; on desktop web, render as a modal dialog with scrollable content, focus management, and a visible primary Save button.
- [ ] Do not show reminder scheduling in this form.

Acceptance:

- A link can be saved with only URL and title/type/time defaults; optional fields do not block saving.
- Invalid protocols and malformed URLs are rejected before database write.
- Re-saving the same user's URL does not create a second item, including concurrent submits.
- A user never sees another user's saved item.
- Form state and errors remain understandable at small viewport height with the keyboard open.

Tests:

- Unit tests for URL validation/normalization and title fallback.
- Component tests for required fields, optional fields, disabled/loading submit, success-to-Saved state transition, explicit close, Save another, duplicate, and failure states.
- Supabase integration test: insert as user A, reject duplicate for A, and ensure user B cannot select/update/delete A's item under RLS.
- Mobile browser test with virtual keyboard/open form, scroll, submit, and close.

### Story 3 — Queue: find and manage saved items

**As a user, I want one searchable list of my active and completed saves, so I can find and manage what I captured.**

Tasks:

- [ ] Replace the current unfiltered queue list with Active and Completed views/tabs; Active is the default.
- [ ] Add title/source search and one content-type filter (All, Read, Watch, Listen).
- [ ] Display title, source domain, type, estimated minutes, optional topic, and saved date.
- [ ] Add Open and Mark done for active items; add Reopen for completed items. Put secondary actions in an accessible overflow menu on compact cards.
- [ ] Add clear empty states for no saves, no search results, no active items, and no completed items.
- [ ] Keep active list newest first; completed list newest completion first.
- [ ] Paginate or use a reasonable initial load limit if needed; search must still work across the user's full queue (server query when queue size warrants it).
- [ ] On phone/tablet use full-width stacked cards; on desktop use a spacious list with actions aligned consistently.

Acceptance:

- Search matches title and source domain without case sensitivity.
- Type filter and search compose; clearing either restores the expected list.
- Reopen returns an item to Active and makes it eligible for the picker again.

Tests:

- Unit tests for search/filter predicates and active/completed sorting.
- Component tests for empty/loading/error states and reopen.
- Supabase integration checks for owner-only item updates and deletes under RLS.
- Responsive checks for long titles, narrow width, action menu, and large text scaling.

### Story 4 — Completion and weekly progress

**As a user, I want to mark something finished and see a small sign of progress, so my queue stays useful without becoming a productivity dashboard.**

Tasks:

- [ ] Add a database migration adding nullable `completed_at` to `saved_items`; null means active and non-null means completed. Preserve existing rows as active.
- [ ] Add an index suitable for per-user active/completed retrieval and completion date lookup.
- [ ] Mark done by setting `completed_at` to the current timestamp; reopen by setting it to null.
- [ ] Prevent repeat completion actions from incrementing the count more than once; count rows, not client click events.
- [ ] Calculate the count from local week start to now using a clear week-start convention (Monday) and convert bounds to UTC for the query.
- [ ] Display “N completed this week” on Home. Do not add streaks, charts, percentages, or scoring.
- [ ] If completion write fails, keep the item visible as active and show a retryable error.

Acceptance:

- Mark done removes the item from Home and Active and adds it to Completed.
- Reopen removes it from Completed and makes it active again.
- Week-boundary behavior works around local timezone and daylight-saving transitions.
- Existing data remains active after migration.

Tests:

- Migration test against a database with existing rows.
- Unit tests for Monday week boundaries, local-to-UTC bounds, daylight-saving change, and count calculation.
- Integration tests for complete/reopen idempotence and owner-only write.
- Component tests for count, loading/error, and done/reopen feedback.

### Story 5 — Incoming share: save from other apps

**As a user who finds a link in another app, I want Read Later available in the system share sheet, so I can save without copying and switching manually.**

Tasks:

- [ ] Add the PWA `share_target` manifest configuration for title, text, and URL.
- [ ] Implement a service-worker share receiver using POST + multipart form data; validate and hand the payload to the app via a one-time IndexedDB record or equivalent. Avoid putting shared private links in query strings/history.
- [ ] Parse URL from any incoming field: some Android source apps send the URL inside shared text rather than the URL field. Extract the first valid HTTP/HTTPS URL and preserve any supplied title/text as editable draft data.
- [ ] Open the shared link directly in the Save Link flow when the user has a valid session. If signed out, hold the one-time draft locally through sign-in and then show the form; don't save before user confirmation.
- [ ] Clear the one-time share payload after successful handoff/save, and handle duplicate, malformed, or missing URL gracefully.
- [ ] Keep paste-link capture available on web and unsupported devices.
- [ ] Add a small help note explaining that Read Later must be installed and that iOS share-target receiving is not supported by the PWA; don't imply universal availability.
- [ ] Deploy to HTTPS and verify the installed PWA manifest/service worker update before testing.

Acceptance:

- On a supported installed PWA, sharing a URL from a browser opens Read Later's quick-save flow with the URL filled in.
- Shared text with a URL but no URL field is parsed correctly; title remains editable.
- Invalid or absent URL does not crash or create a blank item.
- The shared item is not written until the user presses Save.
- On unsupported browsers/iOS, manual paste works and help text sets the right expectation.

Tests:

- Unit tests for share payload extraction from `url`, `text`, and `title`; multiple URLs; invalid input; HTML entities if applicable.
- Service-worker tests for POST receiver and one-time handoff/cleanup.
- End-to-end tests on installed Chrome Android (primary share-target platform) and Chromium desktop where supported.
- Manual device matrix: Android Chrome installed PWA; desktop Chromium installed PWA; iPhone Safari copy/paste fallback; tablet touch layout.
- Regression test service worker offline shell/cache behavior after adding POST handling.

### Story 6 — Profile, password reset, install help, and sign out

**As a signed-in user, I want to see my account details, manage my password, install the app when useful, and sign out safely.**

Tasks:

- [ ] Replace Settings with a Profile screen that shows the user's display name and email.
- [ ] Change password sends a Supabase Auth password-reset email to the signed-in account and explains that the link will arrive by email; show sent, error, and retry states.
- [ ] Show Change password only for accounts with email/password sign-in; for Google-only accounts, omit the action rather than offering a non-working password flow.
- [ ] Add Install app to Profile. Trigger native install where supported; otherwise show device-specific install instructions. Keep install status and popup dismissal device-local.
- [ ] On desktop, keep Sign out visible in the sidebar footer. On phone/tablet, provide Sign out on the Profile screen.
- [ ] Remove custom availability slots, category management, and push notification preference from MVP account UI.
- [ ] Keep Google sign-in and email auth behavior unchanged; validate redirect allowlist for production domain.
- [ ] Ensure sign-out clears user-specific in-memory state and returns to the existing auth screen.

Acceptance:

- Profile replaces Settings and shows the user's display name and email on all form factors.
- Change password appears only for accounts with email/password sign-in and sends a reset email to the signed-in account.
- Install app is always reachable from Profile; the platform-aware popup appears on first app opening across mobile/tablet/desktop and can be dismissed without recurring.
- Desktop Sign out is visible in the sidebar footer; mobile/tablet Sign out is on Profile.
- Sign out ends the Supabase session and no previous user's queue remains visible during/after sign-out.
- Password reset email confirmation and errors are communicated without exposing whether an account exists beyond the signed-in email.

Tests:

- Component tests for Profile identity, password-reset request/sent/error states, install instructions/native prompt, Home install-popup timing/eligibility/dismissal, and sign-out action.
- Auth test that Google-only accounts do not show Change password.
- Auth smoke tests for email sign-in, Google sign-in, refresh/session restoration, sign-out, and redirect back to the app.
- Verify persisted data is still available after signing back in and on a second signed-in device.

## Backend and data work

### Required database work

- [x] Add and apply migration `0003_mvp_item_lifecycle.sql` with `completed_at timestamptz null`, optional `category`, and an index for user/status/completion queries. User confirmed Supabase application is complete.
- [ ] Keep current `saved_items` and `user_settings` RLS ownership rules. Verify the settings table no longer needs to be read for the Home picker.
- [ ] Keep `reminder_at`, `free_time_slots`, `push_enabled`, and old category data intact for now; hide deferred features in the product UI rather than destructive data cleanup.
- [ ] Update TypeScript `Item` type and generated/shared DB types to include `completed_at`.
- [ ] Confirm Supabase project applies migrations in order in local/staging/production.

### Server-side functions

| Function | MVP status | Purpose |
| --- | --- | --- |
| Supabase Auth / Postgres CRUD | Required; already configured | Use the signed-in Supabase client and RLS for saved-item insert/select/update. No custom server required for routine save, queue, done, or weekly count. |
| Share receiver service worker | Required for PWA share target; not a server function | Accept OS share payload and hand off to the installed app. No provider key. |
| `resolve-link-metadata` Supabase Edge Function | Optional phase after core flow | Fetch public OG/title metadata server-side; optionally call YouTube API for exact title/duration. Store API key as Edge Function secret. |
| Push scheduler / notification delivery | Out of MVP | Requires push subscription, VAPID or provider credentials, scheduled backend job, permission flow, and delivery monitoring. Do not create a stub toggle. |

If metadata function is built:

- [ ] Validate URL scheme, hostname, DNS/IP, and every redirect; block localhost, private, link-local, and cloud metadata IP ranges to prevent SSRF.
- [ ] Limit redirects, bytes, response type, and execution time; send a descriptive user-agent; no browser impersonation or access-control evasion.
- [ ] Parse metadata without executing page scripts; sanitize title/text; never render arbitrary remote HTML in the app.
- [ ] Add provider-specific YouTube lookup via `videos.list` only for recognized YouTube URLs. A failed lookup falls back to user input.
- [ ] Add rate limiting/cache and avoid logging full shared URLs or API keys.
- [ ] Keep `YOUTUBE_API_KEY` in Supabase Edge Function secrets; do not put it in `VITE_*` variables or client bundles.
- [ ] Test blocked domains, redirect-to-private-IP, oversized response, timeout, missing tags, private video, malformed YouTube URL, API quota/error, and valid article/video metadata.

## Testing plan and release gate

### Test layers

1. **Unit:** URL/share parsing, fit/sort/filter rules, local-week bounds, metadata fallbacks.
2. **Component:** form validation, navigation, loading/empty/error states, completion actions, responsive interactions.
3. **Database integration:** migration from current schema, duplicate handling, RLS isolation, create/edit/complete/reopen.
4. **End-to-end:** sign in → save → set time → open recommendation → mark done → reopen from Completed; repeat at desktop and phone sizes.
5. **Manual PWA/device:** install and share target on Android Chrome; browser/web fallback on iOS; tablet touch navigation; offline shell and reconnection.

### Release checklist

- [ ] `npm run build` succeeds with TypeScript checks.
- [ ] No runtime console errors during the main flow.
- [ ] Phone/tablet bottom nav and desktop sidebar are both verified at the target sizes.
- [ ] Keyboard-only navigation and visible focus pass on all primary screens.
- [ ] Supabase RLS tests show user A cannot read or mutate user B's rows.
- [ ] Save and completion changes sync after sign-in on a second device/browser.
- [ ] PWA installed share target works on a supported device; unsupported-device fallback is clear.
- [ ] Environment variables contain no service-role keys or YouTube key in client-visible `VITE_*` settings.
- [ ] Production origin is HTTPS and Supabase Auth redirect allowlist includes the production callback destination.

## Suggested implementation sequence

1. Test foundation: add runner, fixtures, isolated database test path, and documented commands.
2. Shell/navigation and remove obsolete onboarding/settings controls.
3. Completion/category migration and shared item data actions.
4. Home picker and matching rules.
5. Save Link flow used from every entry point.
6. Queue search/filter/complete/reopen and weekly count.
7. Database/RLS and screen-level tests, then the end-to-end main journey.
8. Share target and device-specific fallback tests.
9. Optional metadata function and YouTube duration lookup after the core flow is stable.

Keep each stage small enough to build and verify before starting the next; do not redesign the whole visual system as part of this backlog.
