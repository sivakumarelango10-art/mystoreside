-- CreateTable
CREATE TABLE "ShopperAccount" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastLoginAt" TIMESTAMP(3),

    CONSTRAINT "ShopperAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopperSession" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShopperSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopperLoginCode" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShopperLoginCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShopperAccount_storeId_email_key" ON "ShopperAccount"("storeId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "ShopperSession_tokenHash_key" ON "ShopperSession"("tokenHash");

-- CreateIndex
CREATE INDEX "ShopperSession_accountId_idx" ON "ShopperSession"("accountId");

-- CreateIndex
CREATE INDEX "ShopperLoginCode_storeId_email_createdAt_idx" ON "ShopperLoginCode"("storeId", "email", "createdAt");

-- AddForeignKey
ALTER TABLE "ShopperAccount" ADD CONSTRAINT "ShopperAccount_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopperSession" ADD CONSTRAINT "ShopperSession_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ShopperAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

