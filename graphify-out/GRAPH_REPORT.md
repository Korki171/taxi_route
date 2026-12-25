# Graph Report - taxi_route-paket1  (2026-12-25)

## Corpus Check
- 229 files · ~147,539 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .css 3, .example 1)

## Summary
- 1389 nodes · 5441 edges · 67 communities (49 shown, 18 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 42 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d0d0dc12`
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
- marketplace.ts
- driver.ts
- server/i18n.ts
- 20261115230000_tenders/migration.sql
- 20261027161101_live_fleet_tracking/migration.sql
- db.ts
- Product
- "Rating"
- actorCan
- vercel.json
- tenders.test.ts
- organization/page.tsx
- 20261026110558_pilot_auth_ratelimit/migration.sql
- @types/react-dom@^19.3.0
- Actor
- next.config.ts
- native.ts
- billing.ts
- Transferborsa
- server/push.ts
- lib/i18n.ts
- LiveMap.tsx
- Startseite (/)
- "PushSubscription"
- "QuoteInvitation"
- test
- "PartnerLink"
- "OrgBlock"
- package.json
- "BookingDocument"
- partners.ts
- auftrag/[id]/page.tsx
- price-guide.ts
- parse
- package.json
- tenders.ts
- compilerOptions
- tracking.ts
- requirePermission
- TrackLive.tsx
- text-filter.ts
- permissions.ts
- dependencies
- fahrer/page.tsx
- dispatch.ts
- "OrgLocation"
- @types/web-push@^3.6.4
- ShellNav.tsx
- scripts
- CLAUDE.md
- BILDNACHWEISE.md

## God Nodes (most connected - your core abstractions)
1. `getI18n` - 137 edges
2. `requirePermission()` - 123 edges
3. `getActor()` - 95 edges
4. `notFound()` - 79 edges
5. `runAction()` - 71 edges
6. `invalid()` - 63 edges
7. `actorCan()` - 62 edges
8. `db` - 61 edges
9. `next` - 57 edges
10. `AppShell()` - 50 edges

## Surprising Connections (you probably didn't know these)
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `NativeApp()`  [INFERRED]
  mobile/README.md → src/components/NativeApp.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `PushToggle()`  [INFERRED]
  mobile/README.md → src/components/PushToggle.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `ShiftTracker()`  [INFERRED]
  mobile/README.md → src/components/ShiftTracker.tsx
- `at()` --calls--> `fromLocalInput()`  [EXTRACTED]
  prisma/demo-boerse.ts → src/lib/format.ts
- `at()` --calls--> `fromLocalInput()`  [EXTRACTED]
  tests/series.test.ts → src/lib/format.ts

## Import Cycles
- 2-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/notifications.ts`
- 3-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/services/booking-extras.ts -> src/server/notifications.ts`

## Communities (67 total, 18 thin omitted)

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
Cohesion: 0.22
Nodes (20): formatCents(), deliver(), localeOf(), note(), notifyBooked(), notifyBookingReturned(), notifyBookingStatus(), notifyDriverAssigned() (+12 more)

### Community 4 - "actions.ts"
Cohesion: 0.07
Nodes (96): acceptInvitationAction(), acceptQuoteAction(), addJobAlertAction(), addLocationAction(), addPartnerAction(), adminResolveRatingReportAction(), adminReviewCapabilityAction(), adminReviewDocumentAction() (+88 more)

### Community 5 - "boerse/page.tsx"
Cohesion: 0.10
Nodes (48): BoersePage(), BookingsView(), CapacityMarketView(), CHIP_HIDDEN, FILTER_KEYS, GROUPS, InvitationsView(), LIVE_VIEWS (+40 more)

### Community 6 - "errors.ts"
Cohesion: 0.06
Nodes (45): RFC-5545, GET(), GET(), GET(), GET(), GET(), POST(), DELETE() (+37 more)

### Community 7 - "a/[token]/page.tsx"
Cohesion: 0.07
Nodes (39): dynamic, generateMetadata(), Props, SharedRequestPage(), Datenschutz(), metadata, Impressum(), metadata (+31 more)

### Community 8 - "marketplace.ts"
Cohesion: 0.07
Nodes (35): @prisma/client, Place, BOARD_ORDER, BoardFilter, boardFilterSchema, BOOKING_TO_REQUEST, BookingFrom, BookingTo (+27 more)

### Community 9 - "driver.ts"
Cohesion: 0.10
Nodes (32): at(), driver(), liveFleetDemo(), main(), org(), trail(), loadActor(), assignBooking() (+24 more)

### Community 10 - "server/i18n.ts"
Cohesion: 0.17
Nodes (26): next, BillingPage(), InvitePage(), LoginCodePage(), LoginPage(), ForgotPasswordPage(), ResetPasswordPage(), RegisterPage() (+18 more)

### Community 11 - "20261115230000_tenders/migration.sql"
Cohesion: 0.42
Nodes (8): "Tender", Tender_awardedBidId_key, Tender_number_key, Tender_requesterOrgId_idx, Tender_status_bidDeadline_idx, "TenderBid", TenderBid_providerOrgId_idx, TenderBid_tenderId_providerOrgId_key

### Community 12 - "20261027161101_live_fleet_tracking/migration.sql"
Cohesion: 0.43
Nodes (7): Booking_driverId_idx, "DriverShift", DriverShift_organizationId_endedAt_idx, DriverShift_userId_endedAt_idx, "PositionPing", PositionPing_recordedAt_idx, PositionPing_shiftId_recordedAt_idx

### Community 13 - "db.ts"
Cohesion: 0.18
Nodes (29): vitest, db, globalForPrisma, createTransferRequest(), getTransferRequest(), searchBoard(), takeFixedPriceRequest(), addPartner() (+21 more)

### Community 14 - "Product"
Cohesion: 0.20
Nodes (9): Brand Commitments, Capabilities and Constraints, Evidence on Hand, Operating Context, Platform, Positioning, Product, Product Purpose (+1 more)

### Community 15 - ""Rating""
Cohesion: 0.39
Nodes (6): "Rating", Rating_bookingId_fromOrgId_key, Rating_toOrgId_idx, "RatingReport", RatingReport_ratingId_orgId_key, RatingReport_resolvedAt_idx

### Community 16 - "actorCan"
Cohesion: 0.16
Nodes (37): EditRequestPage(), TenderPage(), NewTenderPage(), DirectoryPage(), NewRequestPage(), FleetPage(), CHECK_BADGE, CHECK_TEXT (+29 more)

### Community 19 - "organization/page.tsx"
Cohesion: 0.14
Nodes (22): AdminRatingReportsPage(), AdminOrgPage(), AdminPage(), PlanCell(), STATUSES, TYPES, NoOrg(), NavProgress() (+14 more)

### Community 20 - "20261026110558_pilot_auth_ratelimit/migration.sql"
Cohesion: 0.53
Nodes (5): "PasswordResetToken", PasswordResetToken_tokenHash_key, PasswordResetToken_userId_idx, "RateLimitHit", RateLimitHit_key_createdAt_idx

### Community 22 - "Actor"
Cohesion: 0.20
Nodes (9): Actor, agencyOverview(), transferInclude, TransferRow, transferState(), median(), orgStats(), RouteStat (+1 more)

### Community 24 - "native.ts"
Cohesion: 0.09
Nodes (37): Android (`android/`), Bauen und testen, Einmalig: Konten, Hinweise für die Stores, iOS (`ios/`), Projekt erzeugen, Transferborsa Fahrer-App (iOS und Android), generateMetadata() (+29 more)

### Community 25 - "billing.ts"
Cohesion: 0.29
Nodes (11): GET(), addDays(), fromLocalInput(), toLocalInput(), planSchema, billingMonth(), BillingTrip, csvLine() (+3 more)

### Community 26 - "Transferborsa"
Cohesion: 0.05
Nodes (35): Berechtigungsmodell, Datenmodelle, Gewählte Architektur, Implementierungsplan, Live-Flottenkarte und Fahrer, Offene Fragen (Annahmen getroffen, reversibel), Phase 1: Ist-Zustand (26.10.2026), Phase 4: Reisebüros (Szenario B) (+27 more)

### Community 27 - "server/push.ts"
Cohesion: 0.21
Nodes (15): PushSetup(), b64url(), BUSINESS_ROLES, configure(), fcmAccessToken(), fcmPayload(), nativePushConfigured(), OrgPush (+7 more)

### Community 28 - "lib/i18n.ts"
Cohesion: 0.09
Nodes (20): places, thin(), GET(), BS, EN, Locale, LOCALE_COOKIE, LOCALES (+12 more)

### Community 30 - "LiveMap.tsx"
Cohesion: 0.17
Nodes (17): ago(), AUSTRIA, Basemap, duration(), esc(), headingOf(), legLabels(), legRoles() (+9 more)

### Community 33 - ""PushSubscription""
Cohesion: 0.70
Nodes (4): "PushSubscription", PushSubscription_endpoint_key, PushSubscription_organizationId_idx, PushSubscription_userId_idx

### Community 34 - ""QuoteInvitation""
Cohesion: 0.24
Nodes (7): "QuoteInvitation", QuoteInvitation_providerOrgId_status_idx, QuoteInvitation_requestId_providerOrgId_key, "Message", Message_requestId_threadOrgId_createdAt_idx, "SavedRequest", SavedRequest_requestId_idx

### Community 35 - "test"
Cohesion: 0.08
Nodes (25): DATABASE_URL, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, jobs, test, name, on (+17 more)

### Community 36 - ""PartnerLink""
Cohesion: 0.38
Nodes (5): "PartnerLink", PartnerLink_orgId_partnerOrgId_key, PartnerLink_partnerOrgId_idx, "JobAlert", JobAlert_organizationId_idx

### Community 37 - ""OrgBlock""
Cohesion: 0.83
Nodes (3): "OrgBlock", OrgBlock_blockedOrgId_idx, OrgBlock_orgId_blockedOrgId_key

### Community 38 - "package.json"
Cohesion: 0.12
Nodes (16): devDependencies, dotenv-cli@^11.0.0, prisma@^6.19.3, tsx@^4.23.15, @types/leaflet@^1.9.22, @types/node@^22.20.5, @types/react@^19.3.0, typescript@^5.9.3 (+8 more)

### Community 40 - "partners.ts"
Cohesion: 0.15
Nodes (18): HANDOFF_SHARE_OPTIONS, HandoffSplit, MAX_HANDOFF_SHARE_PERCENT, splitHandoff(), acceptQuote(), cancelTermsSnapshot(), ownVehicleId(), scopeSnapshot() (+10 more)

### Community 41 - "auftrag/[id]/page.tsx"
Cohesion: 0.15
Nodes (19): RequestDetailPage(), stageIndex(), STAGES, SaveButton(), Stops(), Ticket(), StarMark(), StarRow() (+11 more)

### Community 42 - "price-guide.ts"
Cohesion: 0.27
Nodes (8): RouteGuide(), estimateMinutes(), MIN_PRICE_EUR, PRICE_PER_KM_HIGH, PRICE_PER_KM_LOW, round5(), routeGuide(), planConflicts()

### Community 43 - "parse"
Cohesion: 0.05
Nodes (83): db, main(), zod, isPayingType(), derive(), hashPassword(), verifyPassword(), createSession() (+75 more)

### Community 51 - "package.json"
Cohesion: 0.18
Nodes (10): @capacitor/core@^8.6.2, @fontsource/instrument-serif@^5.3.1, description, @capacitor/core, name, prisma, seed, private (+2 more)

### Community 52 - "tenders.ts"
Cohesion: 0.12
Nodes (20): dynamic, GET, POST, run(), makeT(), translate(), appUrl(), Email (+12 more)

### Community 53 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 54 - "tracking.ts"
Cohesion: 0.21
Nodes (10): GET(), BY_ID, getPlace(), Point, ROAD_FACTOR, decodePolyline(), LatLng, trackingView() (+2 more)

### Community 57 - "requirePermission"
Cohesion: 0.08
Nodes (74): bookingTransitionAction(), isPlaceId(), requireBookingSide(), requirePermission(), conflict(), forbidden(), invalid(), notFound() (+66 more)

### Community 58 - "TrackLive.tsx"
Cohesion: 0.19
Nodes (12): maplibre-gl@^4.7.1, @maplibre/maplibre-gl-leaflet@^0.1.4, leaflet, maplibre-gl, @maplibre/maplibre-gl-leaflet, BoardMap(), BoardMapPoint, BoardMapRide (+4 more)

### Community 59 - "text-filter.ts"
Cohesion: 0.21
Nodes (13): ALLOWED, BAD, BAD_WORDS, checkText(), containsBadWord(), hasPhone(), LEET, maskedBadWord() (+5 more)

### Community 60 - "permissions.ts"
Cohesion: 0.23
Nodes (9): ALL, can(), decide(), Decision, OrgAuthzInput, PERMISSION_CAPABILITY, PERMISSIONS, ROLE_PERMISSIONS (+1 more)

### Community 62 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, @fontsource-variable/geist@^5.3.1, leaflet@^1.9.4, next@^15.5.28, pdf-lib@^1.17.1, @prisma/client@^6.19.3, react@^19.1.1, react-dom@^19.1.1 (+8 more)

### Community 64 - "fahrer/page.tsx"
Cohesion: 0.15
Nodes (17): react, TEXT, CurrentTrip(), DriverPage(), flightUrl(), metadata, navUrl(), NEXT_STEP (+9 more)

### Community 66 - "dispatch.ts"
Cohesion: 0.18
Nodes (16): GET(), haversineKm(), nearestPlace(), assignSchema, DRIVING_ROLES, listDispatchBookings(), listDrivers(), liveFleet() (+8 more)

### Community 73 - "ShellNav.tsx"
Cohesion: 0.32
Nodes (5): currentHref(), ICON, Icon(), NavItem, ShellNav()

### Community 76 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:demo, db:deploy, db:migrate, db:seed, dev, lint (+5 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 341 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `server/i18n.ts` to `fahrer/page.tsx`, `actions.ts`, `boerse/page.tsx`, `a/[token]/page.tsx`, `auftrag/[id]/page.tsx`, `ShellNav.tsx`, `actorCan`, `package.json`, `organization/page.tsx`, `tenders.ts`, `next.config.ts`, `native.ts`, `lib/i18n.ts`, `dependencies`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `20261026102414_phase3_marketplace/migration.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.14666666666666667 - nodes in this community are weakly interconnected._
- **Why does `getI18n` connect `server/i18n.ts` to `fahrer/page.tsx`, `dispatch.ts`, `notifications.ts`, `boerse/page.tsx`, `errors.ts`, `a/[token]/page.tsx`, `auftrag/[id]/page.tsx`, `actorCan`, `organization/page.tsx`, `tenders.ts`, `tracking.ts`, `native.ts`, `billing.ts`, `server/push.ts`, `lib/i18n.ts`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Should `mobile/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07862903225806452 - nodes in this community are weakly interconnected._
- **Why does `@prisma/client` connect `marketplace.ts` to `actions.ts`, `errors.ts`, `a/[token]/page.tsx`, `driver.ts`, `db.ts`, `actorCan`, `organization/page.tsx`, `Actor`, `server/push.ts`, `partners.ts`, `auftrag/[id]/page.tsx`, `parse`, `package.json`, `tenders.ts`, `tracking.ts`, `requirePermission`, `permissions.ts`, `dependencies`, `dispatch.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06545454545454546 - nodes in this community are weakly interconnected._