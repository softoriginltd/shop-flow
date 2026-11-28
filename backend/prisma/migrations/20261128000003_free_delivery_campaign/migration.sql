ALTER TABLE "products"
  ADD COLUMN "freeDelivery" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "settings"
  ADD COLUMN "freeDeliveryActive" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "freeDeliveryMode" TEXT NOT NULL DEFAULT 'ALL';
