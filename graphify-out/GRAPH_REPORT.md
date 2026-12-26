# Graph Report - taxi_route-paket1  (2026-12-25)

## Corpus Check
- 252 files · ~159,016 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .css 3, .example 1)

## Summary
- 1521 nodes · 6011 edges · 85 communities (63 shown, 22 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `df076f7f`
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
- Landing.tsx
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
- t/[token]/page.tsx
- native.ts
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
- ratings.ts
- compilerOptions
- demo-boerse.ts
- package.json
- requirePermission
- TrackLive.tsx
- text-filter.ts
- order-links.ts
- requirePermission
- dependencies
- "PushSubscription"
- fahrer/page.tsx
- bestelllinks/page.tsx
- dispatch.ts
- "OrderLink"
- opengraph-image.tsx
- updates
- not-found.tsx
- stats.ts
- next.config.ts
- ShellNav.tsx
- smoke.mjs
- "LoginChallenge"
- scripts
- "Message"
- "OrgLocation"
- health/route.ts
- pdf-lib
- react-dom
- typescript@^5.9.3
- CLAUDE.md
- BILDNACHWEISE.md

## God Nodes (most connected - your core abstractions)
1. `getI18n` - 149 edges
2. `requirePermission()` - 129 edges
3. `getActor()` - 100 edges
4. `notFound()` - 84 edges
5. `runAction()` - 77 edges
6. `db` - 68 edges
7. `invalid()` - 68 edges
8. `next` - 67 edges
9. `actorCan()` - 66 edges
10. `AppShell()` - 58 edges

## Surprising Connections (you probably didn't know these)
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `NativeApp()`  [INFERRED]
  mobile/README.md → src/components/NativeApp.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `PushToggle()`  [INFERRED]
  mobile/README.md → src/components/PushToggle.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `ShiftTracker()`  [INFERRED]
  mobile/README.md → src/components/ShiftTracker.tsx
- `signIn()` --calls--> `login()`  [EXTRACTED]
  tests/auth.test.ts → src/server/services/auth.ts
- `at()` --calls--> `fromLocalInput()`  [EXTRACTED]
  prisma/demo-boerse.ts → src/lib/format.ts

## Import Cycles
- 2-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/notifications.ts`
- 3-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/services/booking-extras.ts -> src/server/notifications.ts`

## Communities (85 total, 22 thin omitted)

### Community 0 - "20261026102414_phase3_marketplace/migration.sql"
Cohesion: 0.15
Nodes (22): "Booking", Booking_providerOrgId_idx, Booking_quoteId_key, Booking_requesterOrgId_idx, Booking_requestId_key, "CapacityOffer", CapacityOffer_organizationId_idx, CapacityOffer_status_availableFrom_idx (+14 more)

### Community 1 - "mobile/package.json"
Cohesion: 0.08
Nodes (30): appUrl, config, dependencies, @capacitor/android@^8.6.2, @capacitor-community/background-geolocation@^1.3.1, @capacitor/core@^8.6.2, @capacitor-firebase/messaging@^8.6.0, @capacitor/ios@^8.6.2 (+22 more)

### Community 2 - ""Organization""
Cohesion: 0.18
Nodes (19): "AuditEvent", AuditEvent_organizationId_createdAt_idx, "Invitation", Invitation_organizationId_idx, Invitation_tokenHash_key, "Membership", Membership_organizationId_idx, Membership_userId_organizationId_key (+11 more)

### Community 3 - "notifications.ts"
Cohesion: 0.23
Nodes (21): formatCents(), deliver(), localeOf(), mailOrderer(), note(), notifyBooked(), notifyBookingReturned(), notifyBookingStatus() (+13 more)

### Community 4 - "actions.ts"
Cohesion: 0.06
Nodes (110): acceptInvitationAction(), acceptQuoteAction(), addJobAlertAction(), addLocationAction(), addPartnerAction(), adminResolveRatingReportAction(), adminReviewCapabilityAction(), adminReviewDocumentAction() (+102 more)

### Community 5 - "boerse/page.tsx"
Cohesion: 0.10
Nodes (54): BoersePage(), BookingsView(), CapacityMarketView(), CHIP_HIDDEN, FILTER_KEYS, GROUPS, InvitationsView(), LIVE_VIEWS (+46 more)

### Community 6 - "errors.ts"
Cohesion: 0.11
Nodes (26): RFC-5545, GET(), GET(), GET(), share(), CLOSED_BY_CANCEL, isCancelClosed(), NO_SHOW_WAIT_MINUTES (+18 more)

### Community 7 - "Landing.tsx"
Cohesion: 0.15
Nodes (15): generateMetadata(), Home(), generateMetadata(), PreisePage(), HeroFilm(), HeroRide, FAQ, Landing() (+7 more)

### Community 8 - "messages.ts"
Cohesion: 0.11
Nodes (24): T, MESSAGE_TITLE, listNotifications(), categoryFits(), findMatchesForCapacity(), listCapacityWithMatches(), matchCapacity(), MatchInput (+16 more)

### Community 9 - "marketplace.ts"
Cohesion: 0.08
Nodes (25): BOARD_ORDER, BoardFilter, boardFilterSchema, BOOKING_TO_REQUEST, BookingFrom, BookingTo, MarketRequest, marketSelect (+17 more)

### Community 10 - "server/i18n.ts"
Cohesion: 0.19
Nodes (22): next, BillingPage(), metadata, OrderPage(), NewTenderPage(), ConfirmEmailPage(), InvitePage(), LoginCodePage() (+14 more)

### Community 11 - "20261115230000_tenders/migration.sql"
Cohesion: 0.42
Nodes (8): "Tender", Tender_awardedBidId_key, Tender_number_key, Tender_requesterOrgId_idx, Tender_status_bidDeadline_idx, "TenderBid", TenderBid_providerOrgId_idx, TenderBid_tenderId_providerOrgId_key

### Community 12 - "20261027161101_live_fleet_tracking/migration.sql"
Cohesion: 0.43
Nodes (7): Booking_driverId_idx, "DriverShift", DriverShift_organizationId_endedAt_idx, DriverShift_userId_endedAt_idx, "PositionPing", PositionPing_recordedAt_idx, PositionPing_shiftId_recordedAt_idx

### Community 13 - "marketplace.ts"
Cohesion: 0.15
Nodes (30): vitest, lastAlert, onRequestError(), db, globalForPrisma, loadActor(), sentEmails, createTransferRequest() (+22 more)

### Community 14 - "Product"
Cohesion: 0.20
Nodes (9): Brand Commitments, Capabilities and Constraints, Evidence on Hand, Operating Context, Platform, Positioning, Product, Product Purpose (+1 more)

### Community 15 - ""Rating""
Cohesion: 0.39
Nodes (6): "Rating", Rating_bookingId_fromOrgId_key, Rating_toOrgId_idx, "RatingReport", RatingReport_ratingId_orgId_key, RatingReport_resolvedAt_idx

### Community 16 - "actorCan"
Cohesion: 0.12
Nodes (27): react, AdminRatingReportsPage(), TEXT, css(), DayPlanPage(), AccountPage(), MessagesPage(), NoOrg() (+19 more)

### Community 18 - "errors.ts"
Cohesion: 0.13
Nodes (20): db, main(), GET(), dynamic, GET, POST, run(), GET() (+12 more)

### Community 19 - "organization/page.tsx"
Cohesion: 0.20
Nodes (18): AdminOrgPage(), AdminPage(), PlanCell(), STATUSES, TYPES, ALL_CAPS, OrganizationPage(), fmtDate() (+10 more)

### Community 20 - "20261026110558_pilot_auth_ratelimit/migration.sql"
Cohesion: 0.53
Nodes (5): "PasswordResetToken", PasswordResetToken_tokenHash_key, PasswordResetToken_userId_idx, "RateLimitHit", RateLimitHit_key_createdAt_idx

### Community 21 - "validation.ts"
Cohesion: 0.11
Nodes (16): createOrganization(), DEFAULT_CAPABILITIES, PHONE_COUNTRY, registerOrganization(), registerQuick(), Registration, countrySchema, memberRoleSchema (+8 more)

### Community 22 - "parse"
Cohesion: 0.11
Nodes (32): isPlaceId(), Actor, requirePlatformAdmin(), adminGetOrganization(), adminListOrganizations(), adminReviewCapability(), adminReviewDocument(), adminSetOrganizationPlan() (+24 more)

### Community 23 - "t/[token]/page.tsx"
Cohesion: 0.18
Nodes (14): Datenschutz(), metadata, Impressum(), metadata, metadata, Nutzungsbedingungen(), dynamic, metadata (+6 more)

### Community 24 - "native.ts"
Cohesion: 0.09
Nodes (37): Android (`android/`), Bauen und testen, Einmalig: Konten, Hinweise für die Stores, iOS (`ios/`), Projekt erzeugen, Transferborsa Fahrer-App (iOS und Android), generateMetadata() (+29 more)

### Community 25 - "driver.ts"
Cohesion: 0.15
Nodes (12): driverOverview(), openShift(), pointSchema, pointsSchema, POSITION_RETENTION_DAYS, POSITION_STALE_SECONDS, purgeOldPositions(), startSchema (+4 more)

### Community 26 - "Transferborsa"
Cohesion: 0.04
Nodes (42): Berechtigungsmodell, Datenmodelle, Gewählte Architektur, Implementierungsplan, Live-Flottenkarte und Fahrer, Offene Fragen (Annahmen getroffen, reversibel), Phase 1: Ist-Zustand (26.10.2026), Phase 4: Reisebüros (Szenario B) (+34 more)

### Community 27 - "server/push.ts"
Cohesion: 0.19
Nodes (16): PushSetup(), notifyDriverAssigned(), b64url(), BUSINESS_ROLES, configure(), fcmAccessToken(), fcmPayload(), nativePushConfigured() (+8 more)

### Community 28 - "places.ts"
Cohesion: 0.14
Nodes (16): GET(), BS, EN, Locale, LOCALE_COOKIE, LOCALES, pickLocale(), TEXTS (+8 more)

### Community 29 - "members.ts"
Cohesion: 0.29
Nodes (14): assignableRoles(), acceptInvitation(), changeMemberRole(), consumeInvitation(), ensureNotLastOwner(), findOpenInvitation(), getInvitationPreview(), INVITATION_TTL_MS (+6 more)

### Community 30 - "LiveMap.tsx"
Cohesion: 0.15
Nodes (19): ago(), AUSTRIA, Basemap, duration(), esc(), headingOf(), legLabels(), legRoles() (+11 more)

### Community 32 - "tenders.ts"
Cohesion: 0.13
Nodes (19): robots(), sitemap(), makeT(), translate(), appUrl(), Email, sendAll(), Note (+11 more)

### Community 33 - "format.ts"
Cohesion: 0.47
Nodes (5): cache, df(), fmtDateTime(), fmtDay(), TAG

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
Nodes (7): "OrgBlock", OrgBlock_blockedOrgId_idx, OrgBlock_orgId_blockedOrgId_key, "JobAlert", JobAlert_organizationId_idx, "SavedRequest", SavedRequest_requestId_idx

### Community 38 - "package.json"
Cohesion: 0.12
Nodes (16): devDependencies, dotenv-cli@^11.0.0, prisma@^6.19.3, tsx@^4.23.15, @types/node@^22.20.5, @types/react@^19.3.0, @types/react-dom@^19.3.0, @types/web-push@^3.6.4 (+8 more)

### Community 40 - "services/push.ts"
Cohesion: 0.26
Nodes (9): zod, DELETE(), fail(), POST(), nativeSchema, PUSH_HOSTS, removePushSubscription(), savePushSubscription() (+1 more)

### Community 41 - "auftrag/[id]/page.tsx"
Cohesion: 0.10
Nodes (37): @prisma/client, RequestDetailPage(), stageIndex(), STAGES, TenderPage(), DirectoryPage(), NewRequestPage(), EscalateSelect() (+29 more)

### Community 42 - ""Notification""
Cohesion: 0.83
Nodes (3): "Notification", Notification_orgId_createdAt_idx, Notification_requestId_idx

### Community 43 - "auth.ts"
Cohesion: 0.22
Nodes (18): createSession(), invalidateAllSessions(), invalidateSession(), SESSION_COOKIE, SESSION_TTL_MS, validateSessionToken(), generateToken(), hashToken() (+10 more)

### Community 51 - "weitergabe.yml"
Cohesion: 0.10
Nodes (19): concurrency, cancel-in-progress, group, APP_URL, CRON_SECRET, jobs, weitergabe, name (+11 more)

### Community 52 - "ratings.ts"
Cohesion: 0.24
Nodes (15): conflict(), forbidden(), checked(), isVisible(), listBookingRatings(), rateBooking(), ratingDeadline(), RatingSummary (+7 more)

### Community 53 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 54 - "demo-boerse.ts"
Cohesion: 0.23
Nodes (15): at(), driver(), liveFleetDemo(), main(), org(), trail(), recordPositions(), createVehicle() (+7 more)

### Community 56 - "package.json"
Cohesion: 0.18
Nodes (10): description, @types/leaflet@^1.9.22, name, overrides, postcss, prisma, seed, private (+2 more)

### Community 57 - "requirePermission"
Cohesion: 0.14
Nodes (42): bookingTransitionAction(), requireBookingSide(), requirePermission(), invalid(), notFound(), notificationFailed(), listBookingDocuments(), MAX_BOOKING_DOCUMENTS (+34 more)

### Community 58 - "TrackLive.tsx"
Cohesion: 0.14
Nodes (16): maplibre-gl@^5.24.2, @maplibre/maplibre-gl-leaflet@^0.1.4, leaflet, maplibre-gl, @maplibre/maplibre-gl-leaflet, BoardMap(), BoardMapPoint, BoardMapRide (+8 more)

### Community 59 - "text-filter.ts"
Cohesion: 0.21
Nodes (13): ALLOWED, BAD, BAD_WORDS, checkText(), containsBadWord(), hasPhone(), LEET, maskedBadWord() (+5 more)

### Community 60 - "order-links.ts"
Cohesion: 0.25
Nodes (10): createOrderLink(), linkSchema, listOrderLinks(), MAX_ORDER_LINKS, openOrderLink(), orderSchema, orderViaLink(), requireManage() (+2 more)

### Community 61 - "requirePermission"
Cohesion: 0.15
Nodes (20): HANDOFF_SHARE_OPTIONS, HandoffSplit, MAX_HANDOFF_SHARE_PERCENT, splitHandoff(), acceptQuote(), cancelTermsSnapshot(), ownVehicleId(), scopeSnapshot() (+12 more)

### Community 62 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, @capacitor/core@^8.6.2, @fontsource/instrument-serif@^5.3.1, @fontsource-variable/geist@^5.3.1, leaflet@^1.9.4, next@^15.5.28, @prisma/client@^6.19.3, react@^19.1.1 (+10 more)

### Community 63 - ""PushSubscription""
Cohesion: 0.70
Nodes (4): "PushSubscription", PushSubscription_endpoint_key, PushSubscription_organizationId_idx, PushSubscription_userId_idx

### Community 64 - "fahrer/page.tsx"
Cohesion: 0.13
Nodes (24): dynamic, generateMetadata(), Props, SharedRequestPage(), CurrentTrip(), DriverPage(), flightUrl(), metadata (+16 more)

### Community 65 - "bestelllinks/page.tsx"
Cohesion: 0.23
Nodes (10): EditRequestPage(), AUDIENCE, OrderLinksPage(), StatsPage(), PlaceSelect(), local(), OrderFields(), RouteGuide() (+2 more)

### Community 66 - "dispatch.ts"
Cohesion: 0.06
Nodes (54): GET(), GET(), GET(), addDays(), fromLocalInput(), toLocalInput(), BY_ID, estimateMinutes() (+46 more)

### Community 67 - ""OrderLink""
Cohesion: 0.60
Nodes (4): "OrderLink", OrderLink_orgId_idx, OrderLink_token_key, TransferRequest_orderLinkId_idx

### Community 68 - "opengraph-image.tsx"
Cohesion: 0.17
Nodes (5): places, thin(), alt, contentType, size

### Community 69 - "updates"
Cohesion: 0.18
Nodes (10): kleine-updates, update-types, interval, updates, directory, groups, open-pull-requests-limit, package-ecosystem (+2 more)

### Community 71 - "stats.ts"
Cohesion: 0.50
Nodes (4): median(), orgStats(), RouteStat, STAT_PERIODS

### Community 73 - "ShellNav.tsx"
Cohesion: 0.23
Nodes (9): Bell(), Item, Count(), currentHref(), ICON, Icon(), NavItem, ShellNav() (+1 more)

### Community 74 - "smoke.mjs"
Cohesion: 0.50
Nodes (3): base, checks, errors

### Community 76 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:demo, db:deploy, db:migrate, db:seed, dev, lint (+5 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 385 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `server/i18n.ts` to `actions.ts`, `boerse/page.tsx`, `Landing.tsx`, `marketplace.ts`, `actorCan`, `errors.ts`, `organization/page.tsx`, `t/[token]/page.tsx`, `native.ts`, `places.ts`, `tenders.ts`, `auftrag/[id]/page.tsx`, `package.json`, `dependencies`, `fahrer/page.tsx`, `bestelllinks/page.tsx`, `opengraph-image.tsx`, `not-found.tsx`, `next.config.ts`, `ShellNav.tsx`, `health/route.ts`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `20261026102414_phase3_marketplace/migration.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.14666666666666667 - nodes in this community are weakly interconnected._
- **Why does `getI18n` connect `server/i18n.ts` to `notifications.ts`, `actions.ts`, `boerse/page.tsx`, `errors.ts`, `Landing.tsx`, `actorCan`, `errors.ts`, `organization/page.tsx`, `t/[token]/page.tsx`, `native.ts`, `server/push.ts`, `places.ts`, `tenders.ts`, `format.ts`, `auftrag/[id]/page.tsx`, `fahrer/page.tsx`, `bestelllinks/page.tsx`, `dispatch.ts`, `not-found.tsx`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `mobile/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07862903225806452 - nodes in this community are weakly interconnected._
- **Why does `ShiftTracker()` connect `native.ts` to `fahrer/page.tsx`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0575997515913678 - nodes in this community are weakly interconnected._