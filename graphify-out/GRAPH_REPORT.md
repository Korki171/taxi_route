# Graph Report - taxi_route-paket1  (2026-12-25)

## Corpus Check
- 224 files · ~120,657 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .css 3, .example 1)

## Summary
- 1361 nodes · 5327 edges · 80 communities (63 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 41 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7efa3a82`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- 20261026102414_phase3_marketplace/migration.sql
- mobile/package.json
- "Organization"
- marketplace.ts
- actions.ts
- boerse/page.tsx
- pdf/confirmation.ts
- Landing.tsx
- messages.ts
- driver.ts
- server/i18n.ts
- 20261115230000_tenders/migration.sql
- 20261027161101_live_fleet_tracking/migration.sql
- db.ts
- Product
- "Rating"
- actorCan
- vercel.json
- partners.ts
- organization/page.tsx
- 20261026110558_pilot_auth_ratelimit/migration.sql
- price-guide.ts
- errors.ts
- next.config.ts
- native.ts
- server/push.ts
- Transferborsa
- auth.ts
- lib/i18n.ts
- matching.ts
- LiveMap.tsx
- Startseite (/)
- invalid
- "PushSubscription"
- "QuoteInvitation"
- test
- "PartnerLink"
- "OrgBlock"
- package.json
- "BookingDocument"
- tenders.ts
- auftrag/[id]/page.tsx
- notFound
- validation.ts
- ShiftTracker.tsx
- notifications.ts
- compilerOptions
- members.ts
- password-reset.ts
- ratings.ts
- TrackLive.tsx
- text-filter.ts
- permissions.ts
- rateLimit
- dependencies
- LegalPage
- fahrer/page.tsx
- places.ts
- dispatch.ts
- hashPassword
- market.tsx
- "OrgLocation"
- package.json
- storno-noshow.test.ts
- format.ts
- ShellNav.tsx
- Transferborsa Fahrer-App (iOS und Android)
- @types/react@^19.3.0
- scripts
- @types/react-dom@^19.3.0
- CLAUDE.md
- BILDNACHWEISE.md

## God Nodes (most connected - your core abstractions)
1. `getI18n` - 135 edges
2. `requirePermission()` - 123 edges
3. `getActor()` - 93 edges
4. `notFound()` - 79 edges
5. `runAction()` - 71 edges
6. `invalid()` - 63 edges
7. `actorCan()` - 62 edges
8. `db` - 60 edges
9. `next` - 57 edges
10. `AppShell()` - 50 edges

## Surprising Connections (you probably didn't know these)
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `NativeApp()`  [INFERRED]
  mobile/README.md → src/components/NativeApp.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `PushToggle()`  [INFERRED]
  mobile/README.md → src/components/PushToggle.tsx
- `Transferborsa Fahrer-App (iOS und Android)` --references--> `ShiftTracker()`  [INFERRED]
  mobile/README.md → src/components/ShiftTracker.tsx
- `main()` --calls--> `submitQuote()`  [EXTRACTED]
  prisma/demo-boerse.ts → src/server/services/marketplace.ts
- `main()` --calls--> `acceptQuote()`  [EXTRACTED]
  prisma/demo-boerse.ts → src/server/services/marketplace.ts

## Import Cycles
- 2-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/notifications.ts`
- 3-file cycle: `src/server/notifications.ts -> src/server/services/marketplace.ts -> src/server/services/booking-extras.ts -> src/server/notifications.ts`

## Communities (80 total, 17 thin omitted)

### Community 0 - "20261026102414_phase3_marketplace/migration.sql"
Cohesion: 0.15
Nodes (22): "Booking", Booking_providerOrgId_idx, Booking_quoteId_key, Booking_requesterOrgId_idx, Booking_requestId_key, "CapacityOffer", CapacityOffer_organizationId_idx, CapacityOffer_status_availableFrom_idx (+14 more)

### Community 1 - "mobile/package.json"
Cohesion: 0.08
Nodes (30): appUrl, config, dependencies, @capacitor/android@^8.6.2, @capacitor-community/background-geolocation@^1.3.1, @capacitor/core@^8.6.2, @capacitor-firebase/messaging@^8.6.0, @capacitor/ios@^8.6.2 (+22 more)

### Community 2 - ""Organization""
Cohesion: 0.17
Nodes (20): "AuditEvent", AuditEvent_organizationId_createdAt_idx, "Invitation", Invitation_organizationId_idx, Invitation_tokenHash_key, "Membership", Membership_organizationId_idx, Membership_userId_organizationId_key (+12 more)

### Community 3 - "marketplace.ts"
Cohesion: 0.07
Nodes (34): HANDOFF_SHARE_OPTIONS, HandoffSplit, MAX_HANDOFF_SHARE_PERCENT, splitHandoff(), acceptQuote(), BOARD_ORDER, BoardFilter, boardFilterSchema (+26 more)

### Community 4 - "actions.ts"
Cohesion: 0.07
Nodes (86): acceptInvitationAction(), acceptQuoteAction(), addJobAlertAction(), addLocationAction(), addPartnerAction(), adminResolveRatingReportAction(), adminReviewCapabilityAction(), adminReviewDocumentAction() (+78 more)

### Community 5 - "boerse/page.tsx"
Cohesion: 0.15
Nodes (39): dynamic, generateMetadata(), Props, SharedRequestPage(), BoersePage(), BookingsView(), CapacityMarketView(), CHIP_HIDDEN (+31 more)

### Community 6 - "pdf/confirmation.ts"
Cohesion: 0.16
Nodes (16): GET(), GET(), share(), isCancelClosed(), MUTED, NAVY, ORANGE, renderConfirmationPdf() (+8 more)

### Community 7 - "Landing.tsx"
Cohesion: 0.19
Nodes (13): Home(), generateMetadata(), PreisePage(), HeroLights(), FAQ, Landing(), TRUST, USES (+5 more)

### Community 8 - "messages.ts"
Cohesion: 0.19
Nodes (16): notifyNewMessage(), access(), addJobAlert(), alertSchema, canWrite(), listConversations(), listJobAlerts(), listThreads() (+8 more)

### Community 9 - "driver.ts"
Cohesion: 0.17
Nodes (12): POST(), openShift(), pointSchema, pointsSchema, POSITION_RETENTION_DAYS, POSITION_STALE_SECONDS, purgeOldPositions(), recordPositions() (+4 more)

### Community 10 - "server/i18n.ts"
Cohesion: 0.16
Nodes (20): next, InvitePage(), LoginCodePage(), LoginPage(), ForgotPasswordPage(), ResetPasswordPage(), RegisterPage(), QuickRegisterPage() (+12 more)

### Community 11 - "20261115230000_tenders/migration.sql"
Cohesion: 0.42
Nodes (8): "Tender", Tender_awardedBidId_key, Tender_number_key, Tender_requesterOrgId_idx, Tender_status_bidDeadline_idx, "TenderBid", TenderBid_providerOrgId_idx, TenderBid_tenderId_providerOrgId_key

### Community 12 - "20261027161101_live_fleet_tracking/migration.sql"
Cohesion: 0.43
Nodes (7): Booking_driverId_idx, "DriverShift", DriverShift_organizationId_endedAt_idx, DriverShift_userId_endedAt_idx, "PositionPing", PositionPing_recordedAt_idx, PositionPing_shiftId_recordedAt_idx

### Community 13 - "db.ts"
Cohesion: 0.06
Nodes (85): at(), driver(), liveFleetDemo(), main(), org(), trail(), @prisma/client, vitest (+77 more)

### Community 14 - "Product"
Cohesion: 0.20
Nodes (9): Brand Commitments, Capabilities and Constraints, Evidence on Hand, Operating Context, Platform, Positioning, Product, Product Purpose (+1 more)

### Community 15 - ""Rating""
Cohesion: 0.39
Nodes (6): "Rating", Rating_bookingId_fromOrgId_key, Rating_toOrgId_idx, "RatingReport", RatingReport_ratingId_orgId_key, RatingReport_resolvedAt_idx

### Community 16 - "actorCan"
Cohesion: 0.13
Nodes (32): server-only, BillingPage(), AdminRatingReportsPage(), AdminPage(), EditRequestPage(), DirectoryPage(), LiveFleetPage(), FleetPage() (+24 more)

### Community 18 - "partners.ts"
Cohesion: 0.16
Nodes (25): dynamic, GET, POST, run(), requirePermission(), addPartner(), advance(), advanceAudience() (+17 more)

### Community 19 - "organization/page.tsx"
Cohesion: 0.12
Nodes (31): AdminOrgPage(), STATUSES, TYPES, Dashboard(), dayKey(), FEATURES, Figure, OFF_SEASON_MONTHS (+23 more)

### Community 20 - "20261026110558_pilot_auth_ratelimit/migration.sql"
Cohesion: 0.53
Nodes (5): "PasswordResetToken", PasswordResetToken_tokenHash_key, PasswordResetToken_userId_idx, "RateLimitHit", RateLimitHit_key_createdAt_idx

### Community 21 - "price-guide.ts"
Cohesion: 0.38
Nodes (5): MIN_PRICE_EUR, PRICE_PER_KM_HIGH, PRICE_PER_KM_LOW, round5(), routeGuide()

### Community 22 - "errors.ts"
Cohesion: 0.13
Nodes (17): zod, GET(), GET(), POST(), AppError, AppErrorCode, resetRateLimit(), login() (+9 more)

### Community 24 - "native.ts"
Cohesion: 0.19
Nodes (17): generateMetadata(), RootLayout(), NativeApp(), keyBytes(), PushText, PushToggle(), disable(), enable() (+9 more)

### Community 25 - "server/push.ts"
Cohesion: 0.20
Nodes (14): PushSetup(), b64url(), BUSINESS_ROLES, configure(), fcmAccessToken(), fcmPayload(), nativePushConfigured(), OrgPush (+6 more)

### Community 26 - "Transferborsa"
Cohesion: 0.05
Nodes (35): Berechtigungsmodell, Datenmodelle, Gewählte Architektur, Implementierungsplan, Live-Flottenkarte und Fahrer, Offene Fragen (Annahmen getroffen, reversibel), Phase 1: Ist-Zustand (26.10.2026), Phase 4: Reisebüros (Szenario B) (+27 more)

### Community 27 - "auth.ts"
Cohesion: 0.33
Nodes (11): createSession(), invalidateSession(), SESSION_COOKIE, SESSION_TTL_MS, validateSessionToken(), generateToken(), hashToken(), codeHash() (+3 more)

### Community 28 - "lib/i18n.ts"
Cohesion: 0.12
Nodes (13): places, thin(), GET(), EN, LOCALE_COOKIE, LOCALES, pickLocale(), T (+5 more)

### Community 29 - "matching.ts"
Cohesion: 0.25
Nodes (10): estimateMinutes(), requestFields(), categoryFits(), findMatchesForCapacity(), listCapacityWithMatches(), matchCapacity(), MatchInput, MatchResult (+2 more)

### Community 30 - "LiveMap.tsx"
Cohesion: 0.17
Nodes (17): ago(), AUSTRIA, Basemap, duration(), esc(), headingOf(), legLabels(), legRoles() (+9 more)

### Community 32 - "invalid"
Cohesion: 0.29
Nodes (16): bookingTransitionAction(), requireBookingSide(), forbidden(), invalid(), listBookingDocuments(), MAX_BOOKING_DOCUMENTS, participantBooking(), returnBooking() (+8 more)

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
Nodes (16): devDependencies, dotenv-cli@^11.0.0, prisma@^6.19.3, tsx@^4.23.15, @types/leaflet@^1.9.22, @types/node@^22.20.5, @types/web-push@^3.6.4, typescript@^5.9.3 (+8 more)

### Community 40 - "tenders.ts"
Cohesion: 0.16
Nodes (16): Email, bidSchema, closeTender(), createTender(), getTender(), listOpenTenders(), listOwnTenders(), MailOrg (+8 more)

### Community 41 - "auftrag/[id]/page.tsx"
Cohesion: 0.11
Nodes (24): react, RequestDetailPage(), stageIndex(), STAGES, TenderPage(), TEXT, BoardMap(), SaveButton() (+16 more)

### Community 42 - "notFound"
Cohesion: 0.28
Nodes (16): conflict(), notFound(), notificationFailed(), assignBooking(), addBookingStatement(), cancelTransferRequest(), openRequestToMarket(), rejectQuote() (+8 more)

### Community 43 - "validation.ts"
Cohesion: 0.10
Nodes (18): createOrganization(), DEFAULT_CAPABILITIES, PHONE_COUNTRY, registerOrganization(), registerQuick(), Registration, countrySchema, emailSchema (+10 more)

### Community 51 - "ShiftTracker.tsx"
Cohesion: 0.20
Nodes (13): Fix, postPositions(), ShiftTracker(), flush(), keepAwake(), onFix(), onVisible(), TrackerText (+5 more)

### Community 52 - "notifications.ts"
Cohesion: 0.15
Nodes (26): Locale, makeT(), fmt, formatCents(), deliver(), localeOf(), Note, note() (+18 more)

### Community 53 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 54 - "members.ts"
Cohesion: 0.24
Nodes (19): assignableRoles(), audit(), uploadDocument(), acceptInvitation(), changeMemberRole(), consumeInvitation(), ensureNotLastOwner(), findOpenInvitation() (+11 more)

### Community 56 - "password-reset.ts"
Cohesion: 0.27
Nodes (11): invalidateAllSessions(), appUrl(), sendAll(), sendEmail(), sentEmails, checkPasswordResetToken(), findValidToken(), requestPasswordReset() (+3 more)

### Community 57 - "ratings.ts"
Cohesion: 0.20
Nodes (13): RATING_WINDOW_DAYS, checked(), isVisible(), listBookingRatings(), rateBooking(), ratingDeadline(), RatingSummary, replyToRating() (+5 more)

### Community 58 - "TrackLive.tsx"
Cohesion: 0.18
Nodes (11): maplibre-gl@^4.7.1, leaflet, maplibre-gl, BoardMapPoint, BoardMapRide, esc(), stateKey(), TrackLive() (+3 more)

### Community 59 - "text-filter.ts"
Cohesion: 0.21
Nodes (13): ALLOWED, BAD, BAD_WORDS, checkText(), containsBadWord(), hasPhone(), LEET, maskedBadWord() (+5 more)

### Community 60 - "permissions.ts"
Cohesion: 0.21
Nodes (10): ALL, can(), decide(), Decision, OrgAuthzInput, Permission, PERMISSION_CAPABILITY, PERMISSIONS (+2 more)

### Community 61 - "rateLimit"
Cohesion: 0.44
Nodes (9): loginAction(), quickRegisterAction(), registerAction(), registerViaInvitationAction(), requestPasswordResetAction(), verifyLoginCodeAction(), rateLimit(), clientIp() (+1 more)

### Community 62 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, @capacitor/core@^8.6.2, @fontsource/instrument-serif@^5.3.1, leaflet@^1.9.4, @maplibre/maplibre-gl-leaflet@^0.1.4, next@^15.5.28, @prisma/client@^6.19.3, react@^19.1.1 (+9 more)

### Community 63 - "LegalPage"
Cohesion: 0.18
Nodes (9): Datenschutz(), metadata, Impressum(), metadata, NotFound(), metadata, Nutzungsbedingungen(), BackLink() (+1 more)

### Community 64 - "fahrer/page.tsx"
Cohesion: 0.18
Nodes (15): CurrentTrip(), DriverPage(), flightUrl(), metadata, navUrl(), NEXT_STEP, sameDay(), Trip (+7 more)

### Community 65 - "places.ts"
Cohesion: 0.21
Nodes (11): GET(), BY_ID, getPlace(), Place, PLACES, Point, ROAD_FACTOR, decodePolyline() (+3 more)

### Community 66 - "dispatch.ts"
Cohesion: 0.20
Nodes (15): GET(), haversineKm(), nearestPlace(), assignSchema, DRIVING_ROLES, listDispatchBookings(), listDrivers(), liveFleet() (+7 more)

### Community 67 - "hashPassword"
Cohesion: 0.48
Nodes (5): db, main(), derive(), hashPassword(), verifyPassword()

### Community 68 - "market.tsx"
Cohesion: 0.22
Nodes (13): NewTenderPage(), NewRequestPage(), EscalateSelect(), DirectoryEntry, PlaceSelect(), ProviderPicker(), VehicleSelect(), local() (+5 more)

### Community 70 - "package.json"
Cohesion: 0.18
Nodes (10): @fontsource-variable/geist@^5.3.1, pdf-lib@^1.17.1, description, name, prisma, seed, private, version (+2 more)

### Community 71 - "storno-noshow.test.ts"
Cohesion: 0.40
Nodes (5): CLOSED_BY_CANCEL, NO_SHOW_WAIT_MINUTES, NO_SHOW_WAIT_MINUTES_FLIGHT, noShowAllowedFrom(), noShowWaitMinutes()

### Community 72 - "format.ts"
Cohesion: 0.36
Nodes (8): PlanCell(), cache, df(), fmtDate(), fmtDateTime(), fmtDay(), fmtTime(), tag()

### Community 73 - "ShellNav.tsx"
Cohesion: 0.32
Nodes (5): currentHref(), ICON, Icon(), NavItem, ShellNav()

### Community 74 - "Transferborsa Fahrer-App (iOS und Android)"
Cohesion: 0.25
Nodes (7): Android (`android/`), Bauen und testen, Einmalig: Konten, Hinweise für die Stores, iOS (`ios/`), Projekt erzeugen, Transferborsa Fahrer-App (iOS und Android)

### Community 76 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:demo, db:deploy, db:migrate, db:seed, dev, lint (+5 more)

## Knowledge Gaps
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `server/i18n.ts` to `fahrer/page.tsx`, `actions.ts`, `boerse/page.tsx`, `package.json`, `market.tsx`, `Landing.tsx`, `auftrag/[id]/page.tsx`, `ShellNav.tsx`, `actorCan`, `partners.ts`, `organization/page.tsx`, `ShiftTracker.tsx`, `next.config.ts`, `native.ts`, `lib/i18n.ts`, `dependencies`, `LegalPage`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `20261026102414_phase3_marketplace/migration.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.14666666666666667 - nodes in this community are weakly interconnected._
- **Why does `getI18n` connect `boerse/page.tsx` to `fahrer/page.tsx`, `places.ts`, `dispatch.ts`, `market.tsx`, `pdf/confirmation.ts`, `Landing.tsx`, `format.ts`, `auftrag/[id]/page.tsx`, `server/i18n.ts`, `db.ts`, `actorCan`, `organization/page.tsx`, `notifications.ts`, `errors.ts`, `native.ts`, `server/push.ts`, `lib/i18n.ts`, `LegalPage`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `mobile/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07862903225806452 - nodes in this community are weakly interconnected._
- **Why does `@prisma/client` connect `db.ts` to `marketplace.ts`, `actions.ts`, `boerse/page.tsx`, `pdf/confirmation.ts`, `messages.ts`, `actorCan`, `partners.ts`, `organization/page.tsx`, `server/push.ts`, `matching.ts`, `auftrag/[id]/page.tsx`, `validation.ts`, `members.ts`, `ratings.ts`, `permissions.ts`, `dependencies`, `places.ts`, `dispatch.ts`, `hashPassword`, `market.tsx`, `package.json`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `marketplace.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06827880512091039 - nodes in this community are weakly interconnected._
- **Should `actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07379979570990806 - nodes in this community are weakly interconnected._