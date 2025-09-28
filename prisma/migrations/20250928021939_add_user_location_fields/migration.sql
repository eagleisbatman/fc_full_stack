-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "lastKnownLatitude" DOUBLE PRECISION,
ADD COLUMN     "lastKnownLocation" TEXT,
ADD COLUMN     "lastKnownLongitude" DOUBLE PRECISION;
