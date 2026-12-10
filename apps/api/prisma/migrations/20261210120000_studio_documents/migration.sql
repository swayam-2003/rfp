-- CreateTable
CREATE TABLE "StudioDocument" (
    "organizationId" TEXT NOT NULL,
    "collectionPath" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdByUserId" TEXT,
    "updatedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudioDocument_pkey" PRIMARY KEY ("organizationId","collectionPath","documentId")
);

-- CreateTable
CREATE TABLE "StudioBlob" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT,
    "sizeBytes" INTEGER,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioBlob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudioDocument_organizationId_collectionPath_idx" ON "StudioDocument"("organizationId", "collectionPath");

-- CreateIndex
CREATE INDEX "StudioBlob_organizationId_idx" ON "StudioBlob"("organizationId");

-- AddForeignKey
ALTER TABLE "StudioDocument" ADD CONSTRAINT "StudioDocument_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioBlob" ADD CONSTRAINT "StudioBlob_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;