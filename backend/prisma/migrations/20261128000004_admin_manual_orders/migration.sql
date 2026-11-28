CREATE TYPE "OrderOrigin" AS ENUM ('WEBSITE', 'ADMIN_MANUAL');

ALTER TABLE "order_requests"
  ADD COLUMN "origin" "OrderOrigin" NOT NULL DEFAULT 'WEBSITE',
  ADD COLUMN "createdById" TEXT,
  ADD COLUMN "createdByName" TEXT;

CREATE INDEX "order_requests_origin_createdAt_idx" ON "order_requests"("origin", "createdAt");
