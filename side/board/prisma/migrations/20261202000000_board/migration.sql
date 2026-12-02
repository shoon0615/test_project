-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "board";

-- CreateEnum
CREATE TYPE "board"."Visibility" AS ENUM ('public', 'hidden');

-- CreateTable
CREATE TABLE "board"."Member" (
    "id" TEXT NOT NULL,
    "username" VARCHAR(24) NOT NULL,
    "displayName" VARCHAR(24) NOT NULL,
    "salt" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "passwordAlgorithm" TEXT NOT NULL DEFAULT 'scrypt',
    "passwordParameters" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "board"."MemberSession" (
    "tokenDigest" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "MemberSession_pkey" PRIMARY KEY ("tokenDigest")
);

-- CreateTable
CREATE TABLE "board"."AdminIdentity" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,

    CONSTRAINT "AdminIdentity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "board"."AdminSession" (
    "tokenDigest" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("tokenDigest")
);

-- CreateTable
CREATE TABLE "board"."Post" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "content" VARCHAR(5000) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "authorId" TEXT,
    "authorName" TEXT,
    "visibility" "board"."Visibility" NOT NULL DEFAULT 'public',
    "revision" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Post_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "board"."ModerationEvent" (
    "id" TEXT NOT NULL,
    "postId" TEXT,
    "targetPostId" TEXT NOT NULL,
    "actorId" TEXT,
    "actor" TEXT NOT NULL,
    "visibility" "board"."Visibility" NOT NULL,
    "reason" VARCHAR(500) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "postRevision" INTEGER NOT NULL,

    CONSTRAINT "ModerationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "board"."ImportBatch" (
    "fingerprint" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "counts" JSONB NOT NULL,

    CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("fingerprint")
);

-- CreateIndex
CREATE UNIQUE INDEX "Member_username_key" ON "board"."Member"("username");

-- CreateIndex
CREATE INDEX "MemberSession_memberId_idx" ON "board"."MemberSession"("memberId");

-- CreateIndex
CREATE INDEX "MemberSession_expiresAt_idx" ON "board"."MemberSession"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminIdentity_username_key" ON "board"."AdminIdentity"("username");

-- CreateIndex
CREATE INDEX "AdminSession_adminId_idx" ON "board"."AdminSession"("adminId");

-- CreateIndex
CREATE INDEX "AdminSession_expiresAt_idx" ON "board"."AdminSession"("expiresAt");

-- CreateIndex
CREATE INDEX "Post_visibility_createdAt_id_idx" ON "board"."Post"("visibility", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Post_authorId_idx" ON "board"."Post"("authorId");

-- CreateIndex
CREATE INDEX "ModerationEvent_postId_postRevision_idx" ON "board"."ModerationEvent"("postId", "postRevision");

-- CreateIndex
CREATE INDEX "ModerationEvent_actorId_idx" ON "board"."ModerationEvent"("actorId");

-- AddForeignKey
ALTER TABLE "board"."MemberSession" ADD CONSTRAINT "MemberSession_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "board"."Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board"."AdminSession" ADD CONSTRAINT "AdminSession_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "board"."AdminIdentity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board"."Post" ADD CONSTRAINT "Post_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "board"."Member"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board"."ModerationEvent" ADD CONSTRAINT "ModerationEvent_postId_fkey" FOREIGN KEY ("postId") REFERENCES "board"."Post"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board"."ModerationEvent" ADD CONSTRAINT "ModerationEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "board"."AdminIdentity"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Runtime does not receive these privileges through public/anon roles.
REVOKE ALL ON SCHEMA board FROM PUBLIC;
ALTER TABLE board."Post" ADD CONSTRAINT "Post_revision_nonnegative" CHECK (revision >= 0);
ALTER TABLE board."ModerationEvent" ADD CONSTRAINT "Event_revision_positive" CHECK ("postRevision" > 0);
