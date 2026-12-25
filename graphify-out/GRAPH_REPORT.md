# Graph Report - taxi_route-paket1  (2026-12-25)

## Corpus Check
- 234 files · ~150,244 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .css 3, .example 1)

## Summary
- 1413 nodes · 5588 edges · 69 communities (51 shown, 18 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f000177f`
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
- requirePermission
- demo-boerse.ts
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
- context.ts
- next.config.ts
- native.ts
- driver.ts
- Transferborsa
- server/push.ts
- lib/i18n.ts
- members.ts
- LiveMap.tsx
- Startseite (/)
- tenders.ts
- "PushSubscription"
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
- "Message"
- inbox.ts
- compilerOptions
- "JobAlert"
- "SavedRequest"
- notFound
- TrackLive.tsx
- text-filter.ts
- permissions.ts
- dependencies
- fahrer/page.tsx
- dispatch.ts
- "OrgLocation"
- ShellNav.tsx
- scripts
- CLAUDE.md
- BILDNACHWEISE.md

## God Nodes (most connected - your core abstractions)
1. `getI18n` - 139 edges
2. `requirePermission()` - 127 edges
3. `getActor()` - 96 edges
4. `notFound()` - 79 edges
5. `runAction()` - 71 edges
6. `actorCan()` - 64 edges
7. `invalid()` - 63 edges
8. `db` - 63 edges
9. `next` - 59 edges
10. `AppShell()` - 54 edges

## Surprising Connections (you probably didn't know these)
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `NativeApp()`  [INFERRED]
  mobile/README.md → src/components/NativeApp.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `PushToggle()`  [INFERRED]
  mobile/README.md → src/components/PushToggle.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `ShiftTracker()`  [INFERRED]
  mobile/README.md → src/components/ShiftTracker.tsx
- `list()` --calls--> `makeT()`  [EXTRACTED]
  tests/inbox.test.ts → src/lib/i18n.ts
- `liveFleetDemo()` --calls--> `createTransferRequest()`  [EXTRACTED]
  prisma/demo-boerse.ts → src/server/services/marketplace.ts

## Import Cycles
- 2-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/notifications.ts`
- 3-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/services/booking-extras.ts -> src/server/notifications.ts`

## Communities (69 total, 18 thin omitted)

### Community 0 - "20261026102414_phase3_marketplace/migration.sql"
Cohesion: 0.15
Nodes (22): "Booking", Booking_providerOrgId_idx, Booking_quoteId_key, Booking_requesterOrgId_idx, Booking_requestId_key, "CapacityOffer", CapacityOffer_organizationId_idx, CapacityOffer_status_availableFrom_idx (+14 more)

### Community 1 - "mobile/package.json"
Cohesion: 0.08
Nodes (30): appUrl, config, dependencies, @capacitor/android@^8.6.2, @capacitor-community/background-geolocation@^1.3.1, @capacitor/core@^8.6.2, @capacitor-firebase/messaging@^8.6.0, @capacitor/ios@^8.6.2 (+22 more)

### Community 2 - ""Organization""
Cohesion: 0.17
Nodes (20): "AuditEvent", AuditEvent_organizationId_createdAt_idx, "Invitation", Invitation_organizationId_idx, Invitation_tokenHash_key, "Membership", Membership_organizationId_idx, Membership_userId_organizationId_key (+12 more)

### Community 3 - "notifications.ts"
Cohesion: 0.20
Nodes (21): fmtDateTime(), formatCents(), deliver(), localeOf(), Note, note(), notifyBooked(), notifyBookingReturned() (+13 more)

### Community 4 - "actions.ts"
Cohesion: 0.07
Nodes (95): acceptInvitationAction(), acceptQuoteAction(), addJobAlertAction(), addLocationAction(), addPartnerAction(), adminResolveRatingReportAction(), adminReviewCapabilityAction(), adminReviewDocumentAction() (+87 more)

### Community 5 - "boerse/page.tsx"
Cohesion: 0.10
Nodes (49): BoersePage(), BookingsView(), CapacityMarketView(), CHIP_HIDDEN, FILTER_KEYS, GROUPS, InvitationsView(), LIVE_VIEWS (+41 more)

### Community 6 - "errors.ts"
Cohesion: 0.10
Nodes (27): RFC-5545, GET(), GET(), GET(), CLOSED_BY_CANCEL, isCancelClosed(), NO_SHOW_WAIT_MINUTES, NO_SHOW_WAIT_MINUTES_FLIGHT (+19 more)

### Community 7 - "a/[token]/page.tsx"
Cohesion: 0.07
Nodes (32): next, Datenschutz(), metadata, TEXT, Impressum(), metadata, NotFound(), metadata (+24 more)

### Community 8 - "requirePermission"
Cohesion: 0.14
Nodes (27): isPlaceId(), requirePermission(), listInvitations(), access(), addJobAlert(), alertSchema, canWrite(), listConversations() (+19 more)

### Community 9 - "demo-boerse.ts"
Cohesion: 0.17
Nodes (18): at(), driver(), liveFleetDemo(), main(), trail(), assignBooking(), capacitySchema, createVehicle() (+10 more)

### Community 10 - "server/i18n.ts"
Cohesion: 0.18
Nodes (23): server-only, BillingPage(), POST(), InvitePage(), LoginCodePage(), LoginPage(), ForgotPasswordPage(), ResetPasswordPage() (+15 more)

### Community 11 - "20261115230000_tenders/migration.sql"
Cohesion: 0.42
Nodes (8): "Tender", Tender_awardedBidId_key, Tender_number_key, Tender_requesterOrgId_idx, Tender_status_bidDeadline_idx, "TenderBid", TenderBid_providerOrgId_idx, TenderBid_tenderId_providerOrgId_key

### Community 12 - "20261027161101_live_fleet_tracking/migration.sql"
Cohesion: 0.43
Nodes (7): Booking_driverId_idx, "DriverShift", DriverShift_organizationId_endedAt_idx, DriverShift_userId_endedAt_idx, "PositionPing", PositionPing_recordedAt_idx, PositionPing_shiftId_recordedAt_idx

### Community 13 - "marketplace.ts"
Cohesion: 0.06
Nodes (85): org(), vitest, db, globalForPrisma, HANDOFF_SHARE_OPTIONS, HandoffSplit, MAX_HANDOFF_SHARE_PERCENT, loadActor() (+77 more)

### Community 14 - "Product"
Cohesion: 0.20
Nodes (9): Brand Commitments, Capabilities and Constraints, Evidence on Hand, Operating Context, Platform, Positioning, Product, Product Purpose (+1 more)

### Community 15 - ""Rating""
Cohesion: 0.39
Nodes (6): "Rating", Rating_bookingId_fromOrgId_key, Rating_toOrgId_idx, "RatingReport", RatingReport_ratingId_orgId_key, RatingReport_resolvedAt_idx

### Community 16 - "actorCan"
Cohesion: 0.12
Nodes (40): react, EditRequestPage(), TenderPage(), NewTenderPage(), DirectoryPage(), LiveFleetPage(), FleetPage(), css() (+32 more)

### Community 18 - "errors.ts"
Cohesion: 0.14
Nodes (20): GET(), GET(), requireBookingSide(), AppError, AppErrorCode, getBookingDocumentForDownload(), listBookingDocuments(), MAX_BOOKING_DOCUMENTS (+12 more)

### Community 19 - "organization/page.tsx"
Cohesion: 0.19
Nodes (18): AdminRatingReportsPage(), AdminOrgPage(), AdminPage(), PlanCell(), STATUSES, TYPES, NoOrg(), fmtDate() (+10 more)

### Community 20 - "20261026110558_pilot_auth_ratelimit/migration.sql"
Cohesion: 0.53
Nodes (5): "PasswordResetToken", PasswordResetToken_tokenHash_key, PasswordResetToken_userId_idx, "RateLimitHit", RateLimitHit_key_createdAt_idx

### Community 21 - "validation.ts"
Cohesion: 0.11
Nodes (16): createOrganization(), DEFAULT_CAPABILITIES, PHONE_COUNTRY, registerQuick(), Registration, countrySchema, memberRoleSchema, orgProfileSchema (+8 more)

### Community 22 - "context.ts"
Cohesion: 0.18
Nodes (18): zod, Actor, requirePlatformAdmin(), adminListOrganizations(), adminReviewCapability(), adminReviewDocument(), adminSetOrganizationPlan(), adminSetOrganizationStatus() (+10 more)

### Community 24 - "native.ts"
Cohesion: 0.09
Nodes (37): Android (`android/`), Bauen und testen, Einmalig: Konten, Hinweise für die Stores, iOS (`ios/`), Projekt erzeugen, Transferborsa Fahrer-App (iOS und Android), generateMetadata() (+29 more)

### Community 25 - "driver.ts"
Cohesion: 0.15
Nodes (14): POST(), OrgActor, driverOverview(), endShift(), openShift(), pointSchema, pointsSchema, POSITION_STALE_SECONDS (+6 more)

### Community 26 - "Transferborsa"
Cohesion: 0.05
Nodes (35): Berechtigungsmodell, Datenmodelle, Gewählte Architektur, Implementierungsplan, Live-Flottenkarte und Fahrer, Offene Fragen (Annahmen getroffen, reversibel), Phase 1: Ist-Zustand (26.10.2026), Phase 4: Reisebüros (Szenario B) (+27 more)

### Community 27 - "server/push.ts"
Cohesion: 0.18
Nodes (17): PushSetup(), appUrl(), notifyDriverAssigned(), b64url(), BUSINESS_ROLES, configure(), fcmAccessToken(), fcmPayload() (+9 more)

### Community 28 - "lib/i18n.ts"
Cohesion: 0.10
Nodes (18): places, thin(), GET(), BS, EN, Locale, LOCALE_COOKIE, LOCALES (+10 more)

### Community 29 - "members.ts"
Cohesion: 0.29
Nodes (15): assignableRoles(), forbidden(), acceptInvitation(), changeMemberRole(), consumeInvitation(), ensureNotLastOwner(), findOpenInvitation(), getInvitationPreview() (+7 more)

### Community 30 - "LiveMap.tsx"
Cohesion: 0.15
Nodes (19): ago(), AUSTRIA, Basemap, duration(), esc(), headingOf(), legLabels(), legRoles() (+11 more)

### Community 32 - "tenders.ts"
Cohesion: 0.20
Nodes (14): sendAll(), awardTender(), bidSchema, getTender(), listOpenTenders(), mail(), MailOrg, MailTender (+6 more)

### Community 33 - ""PushSubscription""
Cohesion: 0.70
Nodes (4): "PushSubscription", PushSubscription_endpoint_key, PushSubscription_organizationId_idx, PushSubscription_userId_idx

### Community 34 - ""QuoteInvitation""
Cohesion: 0.83
Nodes (3): "QuoteInvitation", QuoteInvitation_providerOrgId_status_idx, QuoteInvitation_requestId_providerOrgId_key

### Community 35 - "test"
Cohesion: 0.08
Nodes (25): DATABASE_URL, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, jobs, test, name, on (+17 more)

### Community 36 - ""PartnerLink""
Cohesion: 0.83
Nodes (3): "PartnerLink", PartnerLink_orgId_partnerOrgId_key, PartnerLink_partnerOrgId_idx

### Community 37 - ""OrgBlock""
Cohesion: 0.83
Nodes (3): "OrgBlock", OrgBlock_blockedOrgId_idx, OrgBlock_orgId_blockedOrgId_key

### Community 38 - "package.json"
Cohesion: 0.10
Nodes (26): description, devDependencies, dotenv-cli@^11.0.0, prisma@^6.19.3, tsx@^4.23.15, @types/leaflet@^1.9.22, @types/node@^22.20.5, @types/react@^19.3.0 (+18 more)

### Community 40 - "services/push.ts"
Cohesion: 0.29
Nodes (8): DELETE(), fail(), POST(), nativeSchema, PUSH_HOSTS, removePushSubscription(), savePushSubscription(), subscriptionSchema

### Community 41 - "auftrag/[id]/page.tsx"
Cohesion: 0.08
Nodes (46): @prisma/client, RequestDetailPage(), stageIndex(), STAGES, NewRequestPage(), ALL_CAPS, BoardMap(), EscalateSelect() (+38 more)

### Community 42 - ""Notification""
Cohesion: 0.83
Nodes (3): "Notification", Notification_orgId_createdAt_idx, Notification_requestId_idx

### Community 43 - "auth.ts"
Cohesion: 0.15
Nodes (28): db, main(), derive(), hashPassword(), verifyPassword(), createSession(), invalidateAllSessions(), invalidateSession() (+20 more)

### Community 52 - "inbox.ts"
Cohesion: 0.18
Nodes (12): dynamic, GET, POST, run(), makeT(), T, translate(), Email (+4 more)

### Community 53 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 57 - "notFound"
Cohesion: 0.19
Nodes (31): bookingTransitionAction(), conflict(), invalid(), notFound(), notificationFailed(), returnBooking(), advanceTrip(), acceptQuote() (+23 more)

### Community 58 - "TrackLive.tsx"
Cohesion: 0.17
Nodes (12): leaflet@^1.9.4, maplibre-gl@^4.7.1, leaflet, maplibre-gl, BoardMapPoint, BoardMapRide, esc(), stateKey() (+4 more)

### Community 59 - "text-filter.ts"
Cohesion: 0.21
Nodes (13): ALLOWED, BAD, BAD_WORDS, checkText(), containsBadWord(), hasPhone(), LEET, maskedBadWord() (+5 more)

### Community 60 - "permissions.ts"
Cohesion: 0.21
Nodes (10): ALL, can(), decide(), Decision, OrgAuthzInput, Permission, PERMISSION_CAPABILITY, PERMISSIONS (+2 more)

### Community 62 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, @capacitor/core@^8.6.2, @fontsource/instrument-serif@^5.3.1, @fontsource-variable/geist@^5.3.1, @maplibre/maplibre-gl-leaflet@^0.1.4, next@^15.5.28, pdf-lib@^1.17.1, @prisma/client@^6.19.3 (+12 more)

### Community 64 - "fahrer/page.tsx"
Cohesion: 0.14
Nodes (22): dynamic, generateMetadata(), Props, SharedRequestPage(), CurrentTrip(), DriverPage(), flightUrl(), metadata (+14 more)

### Community 66 - "dispatch.ts"
Cohesion: 0.07
Nodes (48): GET(), GET(), GET(), RouteGuide(), addDays(), cache, fmtMinutes(), fromLocalInput() (+40 more)

### Community 73 - "ShellNav.tsx"
Cohesion: 0.29
Nodes (7): Count(), currentHref(), ICON, Icon(), NavItem, ShellNav(), usePopover()

### Community 76 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:demo, db:deploy, db:migrate, db:seed, dev, lint (+5 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 343 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getI18n` connect `server/i18n.ts` to `fahrer/page.tsx`, `dispatch.ts`, `notifications.ts`, `boerse/page.tsx`, `errors.ts`, `a/[token]/page.tsx`, `auftrag/[id]/page.tsx`, `actorCan`, `organization/page.tsx`, `inbox.ts`, `native.ts`, `server/push.ts`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `20261026102414_phase3_marketplace/migration.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.14666666666666667 - nodes in this community are weakly interconnected._
- **Why does `next` connect `a/[token]/page.tsx` to `fahrer/page.tsx`, `actions.ts`, `boerse/page.tsx`, `package.json`, `auftrag/[id]/page.tsx`, `server/i18n.ts`, `ShellNav.tsx`, `actorCan`, `organization/page.tsx`, `inbox.ts`, `next.config.ts`, `native.ts`, `lib/i18n.ts`, `dependencies`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `mobile/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07862903225806452 - nodes in this community are weakly interconnected._
- **Why does `requirePermission()` connect `requirePermission` to `tenders.ts`, `dispatch.ts`, `actions.ts`, `boerse/page.tsx`, `errors.ts`, `services/push.ts`, `demo-boerse.ts`, `auftrag/[id]/page.tsx`, `marketplace.ts`, `actorCan`, `errors.ts`, `inbox.ts`, `context.ts`, `notFound`, `permissions.ts`, `members.ts`, `driver.ts`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Should `actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06637806637806638 - nodes in this community are weakly interconnected._