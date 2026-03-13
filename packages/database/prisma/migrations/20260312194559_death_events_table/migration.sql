-- AlterTable
ALTER TABLE "Ts3Server" ADD COLUMN "deathHistoryChannelId" TEXT;

-- CreateTable
CREATE TABLE "CharacterDeathEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ts3ServerId" TEXT NOT NULL,
    "characterName" TEXT NOT NULL,
    "world" TEXT,
    "deathAt" DATETIME NOT NULL,
    "level" INTEGER,
    "killedBy" TEXT,
    "reason" TEXT,
    "category" TEXT NOT NULL,
    "isNotified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CharacterDeathEvent_ts3ServerId_fkey" FOREIGN KEY ("ts3ServerId") REFERENCES "Ts3Server" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "CharacterDeathEvent_ts3ServerId_characterName_deathAt_idx" ON "CharacterDeathEvent"("ts3ServerId", "characterName", "deathAt");
