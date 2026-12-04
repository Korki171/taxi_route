-- Art der Fahrt, damit die Börse auch außerhalb der Wintersaison genutzt wird
CREATE TYPE "RideKind" AS ENUM ('AIRPORT', 'EXCURSION', 'EVENT', 'CELEBRATION', 'SCHOOL', 'OTHER');

ALTER TABLE "TransferRequest" ADD COLUMN "kind" "RideKind" NOT NULL DEFAULT 'AIRPORT';
