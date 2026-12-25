# Graph Report - taxi_route-paket1  (2026-12-25)

## Corpus Check
- 247 files · ~154,417 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .css 3, .example 1)

## Summary
- 1489 nodes · 5809 edges · 79 communities (63 shown, 16 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6697698e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- 20261026102414_phase3_marketplace/migration.sql
- mobile/package.json
- "Organization"
- notifications.ts
- actions.ts
- boerse/page.tsx
- errors.ts
- a/[token]/page.tsx
- messages.ts
- marketplace.ts
- server/i18n.ts
- 20261115230000_tenders/migration.sql
- 20261027161101_live_fleet_tracking/migration.sql
- marketplace.ts
- Product
- "Rating"
- actorCan
- vercel.json
- errors.ts
- organization/page.tsx
- 20261026110558_pilot_auth_ratelimit/migration.sql
- validation.ts
- parse
- LegalPage
- layout.tsx
- driver.ts
- Transferborsa
- server/push.ts
- places.ts
- members.ts
- LiveMap.tsx
- Startseite (/)
- tenders.ts
- format.ts
- "QuoteInvitation"
- test
- "PartnerLink"
- "OrgBlock"
- package.json
- "BookingDocument"
- services/push.ts
- auftrag/[id]/page.tsx
- "Notification"
- auth.ts
- weitergabe.yml
- inbox.ts
- compilerOptions
- "JobAlert"
- "SavedRequest"
- notFound
- TrackLive.tsx
- text-filter.ts
- permissions.ts
- requirePermission
- dependencies
- native.ts
- fahrer/page.tsx
- tracking.ts
- dispatch.ts
- ShiftTracker
- opengraph-image.tsx
- updates
- money.ts
- react
- inbox.test.ts
- ShellNav.tsx
- smoke.mjs
- "LoginChallenge"
- scripts
- CLAUDE.md
- BILDNACHWEISE.md

## God Nodes (most connected - your core abstractions)
1. `getI18n` - 145 edges
2. `requirePermission()` - 127 edges
3. `getActor()` - 98 edges
4. `notFound()` - 81 edges
5. `runAction()` - 74 edges
6. `db` - 66 edges
7. `invalid()` - 66 edges
8. `next` - 65 edges
9. `actorCan()` - 64 edges
10. `AppShell()` - 56 edges

## Surprising Connections (you probably didn't know these)
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `NativeApp()`  [INFERRED]
  mobile/README.md → src/components/NativeApp.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `PushToggle()`  [INFERRED]
  mobile/README.md → src/components/PushToggle.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `ShiftTracker()`  [INFERRED]
  mobile/README.md → src/components/ShiftTracker.tsx
- `at()` --calls--> `fromLocalInput()`  [EXTRACTED]
  prisma/demo-boerse.ts → src/lib/format.ts
- `main()` --calls--> `publishCapacity()`  [EXTRACTED]
  prisma/demo-boerse.ts → src/server/services/fleet.ts

## Import Cycles
- 2-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/notifications.ts`
- 3-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/services/booking-extras.ts -> src/server/notifications.ts`

## Communities (79 total, 16 thin omitted)

### Community 0 - "20261026102414_phase3_marketplace/migration.sql"
Cohesion: 0.15
Nodes (22): "Booking", Booking_providerOrgId_idx, Booking_quoteId_key, Booking_requesterOrgId_idx, Booking_requestId_key, "CapacityOffer", CapacityOffer_organizationId_idx, CapacityOffer_status_availableFrom_idx (+14 more)

### Community 1 - "mobile/package.json"
Cohesion: 0.08
Nodes (30): appUrl, config, dependencies, @capacitor/android@^8.6.2, @capacitor-community/background-geolocation@^1.3.1, @capacitor/core@^8.6.2, @capacitor-firebase/messaging@^8.6.0, @capacitor/ios@^8.6.2 (+22 more)

### Community 2 - ""Organization""
Cohesion: 0.15
Nodes (23): "AuditEvent", AuditEvent_organizationId_createdAt_idx, "Invitation", Invitation_organizationId_idx, Invitation_tokenHash_key, "Membership", Membership_organizationId_idx, Membership_userId_organizationId_key (+15 more)

### Community 3 - "notifications.ts"
Cohesion: 0.17
Nodes (22): formatCents(), Email, deliver(), localeOf(), note(), notifyBooked(), notifyBookingReturned(), notifyBookingStatus() (+14 more)

### Community 4 - "actions.ts"
Cohesion: 0.07
Nodes (92): acceptInvitationAction(), acceptQuoteAction(), addJobAlertAction(), addLocationAction(), addPartnerAction(), adminResolveRatingReportAction(), adminReviewCapabilityAction(), adminReviewDocumentAction() (+84 more)

### Community 5 - "boerse/page.tsx"
Cohesion: 0.11
Nodes (42): BoersePage(), BookingsView(), CapacityMarketView(), CHIP_HIDDEN, FILTER_KEYS, GROUPS, InvitationsView(), LIVE_VIEWS (+34 more)

### Community 6 - "errors.ts"
Cohesion: 0.10
Nodes (27): RFC-5545, GET(), GET(), GET(), CLOSED_BY_CANCEL, isCancelClosed(), NO_SHOW_WAIT_MINUTES, NO_SHOW_WAIT_MINUTES_FLIGHT (+19 more)

### Community 7 - "a/[token]/page.tsx"
Cohesion: 0.09
Nodes (31): dynamic, generateMetadata(), Props, SharedRequestPage(), GET(), generateMetadata(), Home(), generateMetadata() (+23 more)

### Community 8 - "messages.ts"
Cohesion: 0.13
Nodes (21): MESSAGE_TITLE, notifyNewMessage(), listNotifications(), categoryFits(), findMatchesForCapacity(), listCapacityWithMatches(), matchCapacity(), MatchInput (+13 more)

### Community 9 - "marketplace.ts"
Cohesion: 0.07
Nodes (31): HANDOFF_SHARE_OPTIONS, HandoffSplit, MAX_HANDOFF_SHARE_PERCENT, notifyQuoteSubmitted(), BOARD_ORDER, BoardFilter, boardFilterSchema, BOOKING_TO_REQUEST (+23 more)

### Community 10 - "server/i18n.ts"
Cohesion: 0.20
Nodes (19): next, POST(), ConfirmEmailPage(), InvitePage(), LoginCodePage(), LoginPage(), ForgotPasswordPage(), ResetPasswordPage() (+11 more)

### Community 11 - "20261115230000_tenders/migration.sql"
Cohesion: 0.42
Nodes (8): "Tender", Tender_awardedBidId_key, Tender_number_key, Tender_requesterOrgId_idx, Tender_status_bidDeadline_idx, "TenderBid", TenderBid_providerOrgId_idx, TenderBid_tenderId_providerOrgId_key

### Community 12 - "20261027161101_live_fleet_tracking/migration.sql"
Cohesion: 0.43
Nodes (7): Booking_driverId_idx, "DriverShift", DriverShift_organizationId_endedAt_idx, DriverShift_userId_endedAt_idx, "PositionPing", PositionPing_recordedAt_idx, PositionPing_shiftId_recordedAt_idx

### Community 13 - "marketplace.ts"
Cohesion: 0.08
Nodes (65): at(), driver(), liveFleetDemo(), main(), org(), trail(), db, main() (+57 more)

### Community 14 - "Product"
Cohesion: 0.20
Nodes (9): Brand Commitments, Capabilities and Constraints, Evidence on Hand, Operating Context, Platform, Positioning, Product, Product Purpose (+1 more)

### Community 15 - ""Rating""
Cohesion: 0.39
Nodes (6): "Rating", Rating_bookingId_fromOrgId_key, Rating_toOrgId_idx, "RatingReport", RatingReport_ratingId_orgId_key, RatingReport_resolvedAt_idx

### Community 16 - "actorCan"
Cohesion: 0.10
Nodes (47): BillingPage(), AdminRatingReportsPage(), EditRequestPage(), TenderPage(), LiveFleetPage(), FleetPage(), css(), DayPlanPage() (+39 more)

### Community 18 - "errors.ts"
Cohesion: 0.16
Nodes (13): GET(), GET(), AppError, AppErrorCode, getBookingDocumentForDownload(), ALLOWED, deleteDocument(), getDocumentForDownload() (+5 more)

### Community 19 - "organization/page.tsx"
Cohesion: 0.15
Nodes (22): AdminOrgPage(), AdminPage(), PlanCell(), STATUSES, TYPES, ALL_CAPS, OrganizationPage(), EscalateSelect() (+14 more)

### Community 20 - "20261026110558_pilot_auth_ratelimit/migration.sql"
Cohesion: 0.53
Nodes (5): "PasswordResetToken", PasswordResetToken_tokenHash_key, PasswordResetToken_userId_idx, "RateLimitHit", RateLimitHit_key_createdAt_idx

### Community 21 - "validation.ts"
Cohesion: 0.12
Nodes (14): checkPasswordResetToken(), findValidToken(), countrySchema, emailSchema, memberRoleSchema, orgProfileSchema, passwordSchema, phoneSchema (+6 more)

### Community 22 - "parse"
Cohesion: 0.14
Nodes (26): isPlaceId(), requirePlatformAdmin(), adminGetOrganization(), adminListOrganizations(), adminReviewCapability(), adminReviewDocument(), adminSetOrganizationPlan(), adminSetOrganizationStatus() (+18 more)

### Community 23 - "LegalPage"
Cohesion: 0.14
Nodes (11): CSP, nextConfig, Datenschutz(), metadata, Impressum(), metadata, NotFound(), metadata (+3 more)

### Community 24 - "layout.tsx"
Cohesion: 0.24
Nodes (14): generateMetadata(), RootLayout(), NativeApp(), keyBytes(), PushText, PushToggle(), disable(), enable() (+6 more)

### Community 25 - "driver.ts"
Cohesion: 0.17
Nodes (12): POST(), openShift(), pointSchema, pointsSchema, POSITION_RETENTION_DAYS, POSITION_STALE_SECONDS, purgeOldPositions(), recordPositions() (+4 more)

### Community 26 - "Transferborsa"
Cohesion: 0.04
Nodes (42): Berechtigungsmodell, Datenmodelle, Gewählte Architektur, Implementierungsplan, Live-Flottenkarte und Fahrer, Offene Fragen (Annahmen getroffen, reversibel), Phase 1: Ist-Zustand (26.10.2026), Phase 4: Reisebüros (Szenario B) (+34 more)

### Community 27 - "server/push.ts"
Cohesion: 0.21
Nodes (15): PushSetup(), b64url(), BUSINESS_ROLES, configure(), fcmAccessToken(), fcmPayload(), nativePushConfigured(), OrgPush (+7 more)

### Community 28 - "places.ts"
Cohesion: 0.15
Nodes (15): BS, EN, T, TEXTS, TR, Vars, BY_ID, Place (+7 more)

### Community 29 - "members.ts"
Cohesion: 0.29
Nodes (14): assignableRoles(), acceptInvitation(), changeMemberRole(), consumeInvitation(), ensureNotLastOwner(), findOpenInvitation(), getInvitationPreview(), INVITATION_TTL_MS (+6 more)

### Community 30 - "LiveMap.tsx"
Cohesion: 0.15
Nodes (19): ago(), AUSTRIA, Basemap, duration(), esc(), headingOf(), legLabels(), legRoles() (+11 more)

### Community 32 - "tenders.ts"
Cohesion: 0.16
Nodes (21): sendAll(), notificationFailed(), awardTender(), bidSchema, closeTender(), createTender(), getTender(), listOpenTenders() (+13 more)

### Community 33 - "format.ts"
Cohesion: 0.20
Nodes (17): GET(), addDays(), cache, df(), fmtDateTime(), fmtDay(), fmtTime(), fromLocalInput() (+9 more)

### Community 34 - ""QuoteInvitation""
Cohesion: 0.83
Nodes (3): "QuoteInvitation", QuoteInvitation_providerOrgId_status_idx, QuoteInvitation_requestId_providerOrgId_key

### Community 35 - "test"
Cohesion: 0.07
Nodes (26): DATABASE_URL, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, jobs, test, name, on (+18 more)

### Community 36 - ""PartnerLink""
Cohesion: 0.83
Nodes (3): "PartnerLink", PartnerLink_orgId_partnerOrgId_key, PartnerLink_partnerOrgId_idx

### Community 37 - ""OrgBlock""
Cohesion: 0.24
Nodes (7): "OrgBlock", OrgBlock_blockedOrgId_idx, OrgBlock_orgId_blockedOrgId_key, "Message", Message_requestId_threadOrgId_createdAt_idx, "OrgLocation", OrgLocation_organizationId_placeId_key

### Community 38 - "package.json"
Cohesion: 0.09
Nodes (28): description, devDependencies, dotenv-cli@^11.0.0, prisma@^6.19.3, tsx@^4.23.15, @types/leaflet@^1.9.22, @types/node@^22.20.5, @types/react@^19.3.0 (+20 more)

### Community 40 - "services/push.ts"
Cohesion: 0.23
Nodes (10): zod, DELETE(), fail(), POST(), Actor, nativeSchema, PUSH_HOSTS, removePushSubscription() (+2 more)

### Community 41 - "auftrag/[id]/page.tsx"
Cohesion: 0.10
Nodes (44): @prisma/client, RequestDetailPage(), stageIndex(), STAGES, NewTenderPage(), DirectoryPage(), NewRequestPage(), MarketView() (+36 more)

### Community 42 - ""Notification""
Cohesion: 0.83
Nodes (3): "Notification", Notification_orgId_createdAt_idx, Notification_requestId_idx

### Community 43 - "auth.ts"
Cohesion: 0.20
Nodes (24): loginAction(), quickRegisterAction(), registerAction(), registerViaInvitationAction(), requestPasswordResetAction(), verifyLoginCodeAction(), verifyPassword(), createSession() (+16 more)

### Community 51 - "weitergabe.yml"
Cohesion: 0.10
Nodes (19): concurrency, cancel-in-progress, group, APP_URL, CRON_SECRET, jobs, weitergabe, name (+11 more)

### Community 52 - "inbox.ts"
Cohesion: 0.21
Nodes (10): dynamic, GET, POST, run(), robots(), sitemap(), appUrl(), deleteOldNotifications() (+2 more)

### Community 53 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 57 - "notFound"
Cohesion: 0.15
Nodes (35): bookingTransitionAction(), requireBookingSide(), conflict(), forbidden(), invalid(), notFound(), listBookingDocuments(), MAX_BOOKING_DOCUMENTS (+27 more)

### Community 58 - "TrackLive.tsx"
Cohesion: 0.19
Nodes (11): maplibre-gl@^5.24.2, leaflet, maplibre-gl, BoardMapPoint, BoardMapRide, esc(), stateKey(), TrackLive() (+3 more)

### Community 59 - "text-filter.ts"
Cohesion: 0.21
Nodes (13): ALLOWED, BAD, BAD_WORDS, checkText(), containsBadWord(), hasPhone(), LEET, maskedBadWord() (+5 more)

### Community 60 - "permissions.ts"
Cohesion: 0.21
Nodes (10): ALL, can(), decide(), Decision, OrgAuthzInput, Permission, PERMISSION_CAPABILITY, PERMISSIONS (+2 more)

### Community 61 - "requirePermission"
Cohesion: 0.22
Nodes (18): splitHandoff(), requirePermission(), acceptQuote(), cancelTermsSnapshot(), ownVehicleId(), scopeSnapshot(), advance(), advanceAudience() (+10 more)

### Community 62 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, @capacitor/core@^8.6.2, @fontsource/instrument-serif@^5.3.1, @fontsource-variable/geist@^5.3.1, leaflet@^1.9.4, @maplibre/maplibre-gl-leaflet@^0.1.4, next@^15.5.28, pdf-lib@^1.17.1 (+14 more)

### Community 63 - "native.ts"
Cohesion: 0.20
Nodes (11): Fix, postPositions(), TrackerText, BackgroundGeolocation, backgroundGeolocation(), Cap, Listener, NativeHttp (+3 more)

### Community 64 - "fahrer/page.tsx"
Cohesion: 0.18
Nodes (15): CurrentTrip(), DriverPage(), flightUrl(), metadata, navUrl(), NEXT_STEP, sameDay(), Trip (+7 more)

### Community 65 - "tracking.ts"
Cohesion: 0.20
Nodes (10): RouteGuide(), fmtMinutes(), ROAD_FACTOR, MIN_PRICE_EUR, PRICE_PER_KM_HIGH, PRICE_PER_KM_LOW, round5(), routeGuide() (+2 more)

### Community 66 - "dispatch.ts"
Cohesion: 0.20
Nodes (17): GET(), estimateMinutes(), haversineKm(), nearestPlace(), assignSchema, dayPlan(), DRIVING_ROLES, layLanes() (+9 more)

### Community 67 - "ShiftTracker"
Cohesion: 0.19
Nodes (12): Android (`android/`), Bauen und testen, Einmalig: Konten, Hinweise für die Stores, iOS (`ios/`), Projekt erzeugen, Transferborsa Fahrer-App (iOS und Android), ShiftTracker() (+4 more)

### Community 68 - "opengraph-image.tsx"
Cohesion: 0.17
Nodes (5): places, thin(), alt, contentType, size

### Community 69 - "updates"
Cohesion: 0.18
Nodes (10): kleine-updates, update-types, interval, updates, directory, groups, open-pull-requests-limit, package-ecosystem (+2 more)

### Community 70 - "money.ts"
Cohesion: 0.27
Nodes (6): GET(), Locale, LOCALE_COOKIE, LOCALES, fmt, safeInternalPath()

### Community 71 - "react"
Cohesion: 0.29
Nodes (4): react, TEXT, ShareLink(), share()

### Community 72 - "inbox.test.ts"
Cohesion: 0.40
Nodes (5): makeT(), translate(), Note, A, list()

### Community 73 - "ShellNav.tsx"
Cohesion: 0.29
Nodes (7): Count(), currentHref(), ICON, Icon(), NavItem, ShellNav(), usePopover()

### Community 74 - "smoke.mjs"
Cohesion: 0.50
Nodes (3): base, checks, errors

### Community 76 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:demo, db:deploy, db:migrate, db:seed, dev, lint (+5 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 379 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `server/i18n.ts` to `fahrer/page.tsx`, `actions.ts`, `boerse/page.tsx`, `package.json`, `a/[token]/page.tsx`, `react`, `auftrag/[id]/page.tsx`, `money.ts`, `opengraph-image.tsx`, `ShellNav.tsx`, `marketplace.ts`, `actorCan`, `organization/page.tsx`, `inbox.ts`, `LegalPage`, `layout.tsx`, `dependencies`, `native.ts`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `20261026102414_phase3_marketplace/migration.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.14666666666666667 - nodes in this community are weakly interconnected._
- **Why does `getI18n` connect `server/i18n.ts` to `fahrer/page.tsx`, `format.ts`, `dispatch.ts`, `tracking.ts`, `notifications.ts`, `boerse/page.tsx`, `errors.ts`, `a/[token]/page.tsx`, `inbox.test.ts`, `auftrag/[id]/page.tsx`, `actorCan`, `organization/page.tsx`, `LegalPage`, `layout.tsx`, `server/push.ts`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `mobile/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07862903225806452 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `marketplace.ts` to `tenders.ts`, `tracking.ts`, `format.ts`, `opengraph-image.tsx`, `package.json`, `money.ts`, `inbox.test.ts`, `permissions.ts`, `validation.ts`, `parse`, `places.ts`, `members.ts`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `"Organization"` be split into smaller, more focused modules?**
  _Cohesion score 0.1476923076923077 - nodes in this community are weakly interconnected._