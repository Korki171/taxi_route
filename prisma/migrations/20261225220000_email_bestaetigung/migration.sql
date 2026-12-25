-- E-Mail-Adresse bestätigen. Bestehende Konten gelten als bestätigt, damit niemand ausgesperrt wird.
ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3), ADD COLUMN "emailVerifyHash" TEXT, ADD COLUMN "emailVerifyExpiresAt" TIMESTAMP(3);
UPDATE "User" SET "emailVerifiedAt" = CURRENT_TIMESTAMP;
CREATE UNIQUE INDEX "User_emailVerifyHash_key" ON "User"("emailVerifyHash");
