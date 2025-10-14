-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "codeGheller" TEXT NOT NULL,
    "codeNomy" TEXT,
    "description" TEXT NOT NULL,
    "inventory" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ProductPhoto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProductPhoto_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FileUpload" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "uploadedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "meta" JSONB
);

-- CreateTable
CREATE TABLE "OrderNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fileName" TEXT,
    "noteType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "currency" TEXT,
    "createdBy" TEXT,
    "fileUploadedAt" DATETIME,
    "placedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "OrderLine" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderNoteId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "numeroDeBolsa" TEXT,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL,
    "codeGheller" TEXT NOT NULL,
    "codeNomy" TEXT,
    "description" TEXT,
    "remarks" TEXT,
    CONSTRAINT "OrderLine_orderNoteId_fkey" FOREIGN KEY ("orderNoteId") REFERENCES "OrderNote" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OrderLine_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PendingItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderLineId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "remainingQty" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PendingItem_orderLineId_fkey" FOREIGN KEY ("orderLineId") REFERENCES "OrderLine" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PendingItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReceivedItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderLineId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "receivedQty" INTEGER NOT NULL,
    "receivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remarks" TEXT,
    CONSTRAINT "ReceivedItem_orderLineId_fkey" FOREIGN KEY ("orderLineId") REFERENCES "OrderLine" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ReceivedItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WatchlistItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "attemptedNote" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clearedAt" DATETIME,
    CONSTRAINT "WatchlistItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Sale" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "price" DECIMAL,
    "soldAt" DATETIME NOT NULL,
    "source" TEXT,
    CONSTRAINT "Sale_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Product_codeGheller_key" ON "Product"("codeGheller");

-- CreateIndex
CREATE INDEX "Product_codeNomy_idx" ON "Product"("codeNomy");

-- CreateIndex
CREATE INDEX "ProductPhoto_productId_idx" ON "ProductPhoto"("productId");

-- CreateIndex
CREATE INDEX "OrderNote_status_idx" ON "OrderNote"("status");

-- CreateIndex
CREATE INDEX "OrderNote_noteType_idx" ON "OrderNote"("noteType");

-- CreateIndex
CREATE INDEX "OrderLine_orderNoteId_idx" ON "OrderLine"("orderNoteId");

-- CreateIndex
CREATE INDEX "OrderLine_productId_idx" ON "OrderLine"("productId");

-- CreateIndex
CREATE INDEX "OrderLine_codeGheller_idx" ON "OrderLine"("codeGheller");

-- CreateIndex
CREATE UNIQUE INDEX "PendingItem_orderLineId_key" ON "PendingItem"("orderLineId");

-- CreateIndex
CREATE INDEX "PendingItem_productId_idx" ON "PendingItem"("productId");

-- CreateIndex
CREATE INDEX "ReceivedItem_orderLineId_idx" ON "ReceivedItem"("orderLineId");

-- CreateIndex
CREATE INDEX "ReceivedItem_productId_receivedAt_idx" ON "ReceivedItem"("productId", "receivedAt");

-- CreateIndex
CREATE INDEX "WatchlistItem_productId_status_idx" ON "WatchlistItem"("productId", "status");

-- CreateIndex
CREATE INDEX "Sale_productId_soldAt_idx" ON "Sale"("productId", "soldAt");
