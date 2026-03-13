-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Ts3Server" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "queryPort" INTEGER NOT NULL,
    "serverPort" INTEGER,
    "nickname" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "virtualServerId" INTEGER NOT NULL DEFAULT 1,
    "welcomeMessage" TEXT,
    "afkChannelId" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "connectionStatus" TEXT NOT NULL DEFAULT 'DISCONNECTED',
    "lastConnectedAt" DATETIME,
    "lastError" TEXT,
    "allowedMasspokeServerGroups" TEXT,
    "allowedAfkServerGroups" TEXT,
    "autoMoveAfkOnOutputMute" BOOLEAN NOT NULL DEFAULT false,
    "autoMoveAfkOnOutputMuteDelaySec" INTEGER NOT NULL DEFAULT 0,
    "autoMoveAfkOnMicMute" BOOLEAN NOT NULL DEFAULT false,
    "autoMoveAfkOnMicMuteDelayMin" INTEGER NOT NULL DEFAULT 30,
    "autoMoveAfkOnIdle" BOOLEAN NOT NULL DEFAULT false,
    "autoMoveAfkOnIdleDelayMin" INTEGER NOT NULL DEFAULT 30,
    "friendListChannelIds" TEXT,
    "huntedListChannelIds" TEXT,
    "friendStatsChannelId" TEXT,
    "huntedStatsChannelId" TEXT,
    "claimedRespawnsChannelId" TEXT,
    "renderChannelsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "renderIntervalSec" INTEGER NOT NULL DEFAULT 60,
    "maxChannelDescriptionLength" INTEGER NOT NULL DEFAULT 7000,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Ts3Server" ("afkChannelId", "allowedAfkServerGroups", "allowedMasspokeServerGroups", "autoMoveAfkOnIdle", "autoMoveAfkOnIdleDelayMin", "autoMoveAfkOnMicMute", "autoMoveAfkOnMicMuteDelayMin", "autoMoveAfkOnOutputMute", "autoMoveAfkOnOutputMuteDelaySec", "connectionStatus", "createdAt", "host", "id", "isEnabled", "lastConnectedAt", "lastError", "name", "nickname", "password", "queryPort", "serverPort", "updatedAt", "username", "virtualServerId", "welcomeMessage") SELECT "afkChannelId", "allowedAfkServerGroups", "allowedMasspokeServerGroups", "autoMoveAfkOnIdle", "autoMoveAfkOnIdleDelayMin", "autoMoveAfkOnMicMute", "autoMoveAfkOnMicMuteDelayMin", "autoMoveAfkOnOutputMute", "autoMoveAfkOnOutputMuteDelaySec", "connectionStatus", "createdAt", "host", "id", "isEnabled", "lastConnectedAt", "lastError", "name", "nickname", "password", "queryPort", "serverPort", "updatedAt", "username", "virtualServerId", "welcomeMessage" FROM "Ts3Server";
DROP TABLE "Ts3Server";
ALTER TABLE "new_Ts3Server" RENAME TO "Ts3Server";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
