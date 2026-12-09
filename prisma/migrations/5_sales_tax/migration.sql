-- CreateEnum
CREATE TYPE "SaleScope" AS ENUM ('ALL', 'CATEGORIES', 'PRODUCTS');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "cgst" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "igst" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "saleNames" TEXT[],
ADD COLUMN     "sgst" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "taxInclusive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "taxTotal" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "hsnCode" TEXT,
ADD COLUMN     "listPrice" INTEGER,
ADD COLUMN     "taxAmount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "taxRate" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "hsnCode" TEXT,
ADD COLUMN     "taxRate" INTEGER;

-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "defaultTaxRate" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "gstEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pricesIncludeTax" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "Sale" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "DiscountType" NOT NULL,
    "value" INTEGER NOT NULL,
    "scope" "SaleScope" NOT NULL DEFAULT 'ALL',
    "categoryIds" TEXT[],
    "productIds" TEXT[],
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "showBanner" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sale_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Sale_storeId_endsAt_idx" ON "Sale"("storeId", "endsAt");

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

