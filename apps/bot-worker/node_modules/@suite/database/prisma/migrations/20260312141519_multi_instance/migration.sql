/*
  Warnings:

  - Added the required column `ts3ServerId` to the `ChannelTemplate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ts3ServerId` to the `DescriptionRule` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ts3ServerId` to the `Respawn` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ts3ServerId` to the `Ts3GroupMapping` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ts3ServerId` to the `WatchlistEntry` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ChannelTemplate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ts3ServerId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "channelId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ChannelTemplate_ts3ServerId_fkey" FOREIGN KEY ("ts3ServerId") REFERENCES "Ts3Server" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ChannelTemplate" ("channelId", "createdAt", "description", "id", "isEnabled", "key", "name", "title", "updatedAt") SELECT "channelId", "createdAt", "description", "id", "isEnabled", "key", "name", "title", "updatedAt" FROM "ChannelTemplate";
DROP TABLE "ChannelTemplate";
ALTER TABLE "new_ChannelTemplate" RENAME TO "ChannelTemplate";
CREATE UNIQUE INDEX "ChannelTemplate_ts3ServerId_key_key" ON "ChannelTemplate"("ts3ServerId", "key");
CREATE TABLE "new_DescriptionRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ts3ServerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "pattern" TEXT NOT NULL,
    "fieldsMap" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "invalidMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DescriptionRule_ts3ServerId_fkey" FOREIGN KEY ("ts3ServerId") REFERENCES "Ts3Server" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_DescriptionRule" ("createdAt", "fieldsMap", "id", "invalidMessage", "isEnabled", "name", "pattern", "priority", "updatedAt") SELECT "createdAt", "fieldsMap", "id", "invalidMessage", "isEnabled", "name", "pattern", "priority", "updatedAt" FROM "DescriptionRule";
DROP TABLE "DescriptionRule";
ALTER TABLE "new_DescriptionRule" RENAME TO "DescriptionRule";
CREATE TABLE "new_Respawn" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ts3ServerId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "groupName" TEXT,
    "world" TEXT,
    "respawnTimeMin" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'FREE',
    "claimedBy" TEXT,
    "claimedAt" DATETIME,
    "releasedAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Respawn_ts3ServerId_fkey" FOREIGN KEY ("ts3ServerId") REFERENCES "Ts3Server" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Respawn" ("claimedAt", "claimedBy", "code", "createdAt", "groupName", "id", "name", "notes", "releasedAt", "respawnTimeMin", "status", "updatedAt", "world") SELECT "claimedAt", "claimedBy", "code", "createdAt", "groupName", "id", "name", "notes", "releasedAt", "respawnTimeMin", "status", "updatedAt", "world" FROM "Respawn";
DROP TABLE "Respawn";
ALTER TABLE "new_Respawn" RENAME TO "Respawn";
CREATE UNIQUE INDEX "Respawn_ts3ServerId_code_key" ON "Respawn"("ts3ServerId", "code");
CREATE TABLE "new_Ts3GroupMapping" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ts3ServerId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Ts3GroupMapping_ts3ServerId_fkey" FOREIGN KEY ("ts3ServerId") REFERENCES "Ts3Server" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Ts3GroupMapping" ("createdAt", "description", "groupId", "id", "key", "updatedAt") SELECT "createdAt", "description", "groupId", "id", "key", "updatedAt" FROM "Ts3GroupMapping";
DROP TABLE "Ts3GroupMapping";
ALTER TABLE "new_Ts3GroupMapping" RENAME TO "Ts3GroupMapping";
CREATE INDEX "Ts3GroupMapping_ts3ServerId_key_idx" ON "Ts3GroupMapping"("ts3ServerId", "key");
CREATE TABLE "new_WatchlistEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ts3ServerId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "label" TEXT,
    "world" TEXT,
    "guildName" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WatchlistEntry_ts3ServerId_fkey" FOREIGN KEY ("ts3ServerId") REFERENCES "Ts3Server" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_WatchlistEntry" ("createdAt", "guildName", "id", "isEnabled", "label", "name", "type", "updatedAt", "world") SELECT "createdAt", "guildName", "id", "isEnabled", "label", "name", "type", "updatedAt", "world" FROM "WatchlistEntry";
DROP TABLE "WatchlistEntry";
ALTER TABLE "new_WatchlistEntry" RENAME TO "WatchlistEntry";
CREATE INDEX "WatchlistEntry_ts3ServerId_type_name_idx" ON "WatchlistEntry"("ts3ServerId", "type", "name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
