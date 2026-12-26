-- Fester Bestelllink, z. B. für die Rezeption eines Hotels: bestellen ohne Anmeldung.
CREATE TABLE "OrderLink" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "audience" "Audience" NOT NULL DEFAULT 'MARKET',
    "token" TEXT NOT NULL DEFAULT replace((gen_random_uuid())::text, '-'::text, ''::text),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderLink_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "OrderLink_token_key" ON "OrderLink"("token");
CREATE INDEX "OrderLink_orgId_idx" ON "OrderLink"("orgId");
ALTER TABLE "OrderLink" ADD CONSTRAINT "OrderLink_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrderLink" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "TransferRequest" ADD COLUMN "orderLinkId" TEXT;
CREATE INDEX "TransferRequest_orderLinkId_idx" ON "TransferRequest"("orderLinkId");
ALTER TABLE "TransferRequest" ADD CONSTRAINT "TransferRequest_orderLinkId_fkey" FOREIGN KEY ("orderLinkId") REFERENCES "OrderLink"("id") ON DELETE SET NULL ON UPDATE CASCADE;
