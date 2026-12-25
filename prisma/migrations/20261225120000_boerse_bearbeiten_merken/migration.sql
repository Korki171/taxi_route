-- Aufträge bearbeiten: jede Änderung zählt hoch, damit niemand zu Angaben annimmt, die er nicht gesehen hat
ALTER TABLE "TransferRequest" ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 0;

-- Gemerkte Aufträge je Unternehmen
CREATE TABLE "SavedRequest" (
    "orgId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedRequest_pkey" PRIMARY KEY ("orgId","requestId")
);

CREATE INDEX "SavedRequest_requestId_idx" ON "SavedRequest"("requestId");

ALTER TABLE "SavedRequest" ADD CONSTRAINT "SavedRequest_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedRequest" ADD CONSTRAINT "SavedRequest_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "TransferRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SavedRequest" ENABLE ROW LEVEL SECURITY;
-- Fehlte bei den Bewertungen
ALTER TABLE "RatingReport" ENABLE ROW LEVEL SECURITY;
