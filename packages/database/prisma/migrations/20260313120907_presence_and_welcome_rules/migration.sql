-- CreateTable
CREATE TABLE "CharacterPresence" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ts3ServerId" TEXT NOT NULL,
    "characterName" TEXT NOT NULL,
    "world" TEXT,
    "firstSeenAt" DATETIME NOT NULL,
    "lastSeenAt" DATETIME NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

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
    "deathHistoryChannelId" TEXT,
    "renderChannelsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "renderIntervalSec" INTEGER NOT NULL DEFAULT 60,
    "maxChannelDescriptionLength" INTEGER NOT NULL DEFAULT 7000,
    "deathPokeEnabled" BOOLEAN NOT NULL DEFAULT false,
    "friendDeathPokeEnabled" BOOLEAN NOT NULL DEFAULT true,
    "huntedDeathPokeEnabled" BOOLEAN NOT NULL DEFAULT true,
    "deathPokeBurstSize" INTEGER NOT NULL DEFAULT 5,
    "deathPokeCooldownSec" INTEGER NOT NULL DEFAULT 30,
    "friendGuildDeathPokeEnabled" BOOLEAN NOT NULL DEFAULT true,
    "huntedGuildDeathPokeEnabled" BOOLEAN NOT NULL DEFAULT true,
    "huntedLoginAlertEnabled" BOOLEAN NOT NULL DEFAULT false,
    "huntedLoginAlertPoke" BOOLEAN NOT NULL DEFAULT true,
    "huntedLoginAlertMessage" BOOLEAN NOT NULL DEFAULT false,
    "huntedLoginAlertCooldownSec" INTEGER NOT NULL DEFAULT 120,
    "guildMassLoginAlertEnabled" BOOLEAN NOT NULL DEFAULT false,
    "guildMassLoginAlertPoke" BOOLEAN NOT NULL DEFAULT true,
    "guildMassLoginAlertMessage" BOOLEAN NOT NULL DEFAULT false,
    "guildMassLoginThreshold" INTEGER NOT NULL DEFAULT 20,
    "guildMassLoginWindowSec" INTEGER NOT NULL DEFAULT 60,
    "guildMassLoginCooldownSec" INTEGER NOT NULL DEFAULT 300,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "descriptionParserEnabled" BOOLEAN NOT NULL DEFAULT false,
    "onlineServerGroupId" TEXT,
    "offlineServerGroupId" TEXT,
    "noDescriptionServerGroupId" TEXT,
    "removeOldStatusGroups" BOOLEAN NOT NULL DEFAULT true,
    "descriptionRegex" TEXT,
    "useBbcodeColors" BOOLEAN NOT NULL DEFAULT true,
    "showGuildNameInLists" BOOLEAN NOT NULL DEFAULT false,
    "showUpdatedAtInDescriptions" BOOLEAN NOT NULL DEFAULT true,
    "welcomeMessageEnabled" BOOLEAN NOT NULL DEFAULT true,
    "welcomeAllowedServerGroups" TEXT,
    "botChatAllowedServerGroups" TEXT
);
INSERT INTO "new_Ts3Server" ("afkChannelId", "allowedAfkServerGroups", "allowedMasspokeServerGroups", "autoMoveAfkOnIdle", "autoMoveAfkOnIdleDelayMin", "autoMoveAfkOnMicMute", "autoMoveAfkOnMicMuteDelayMin", "autoMoveAfkOnOutputMute", "autoMoveAfkOnOutputMuteDelaySec", "claimedRespawnsChannelId", "connectionStatus", "createdAt", "deathHistoryChannelId", "deathPokeBurstSize", "deathPokeCooldownSec", "deathPokeEnabled", "descriptionParserEnabled", "descriptionRegex", "friendDeathPokeEnabled", "friendGuildDeathPokeEnabled", "friendListChannelIds", "friendStatsChannelId", "guildMassLoginAlertEnabled", "guildMassLoginAlertMessage", "guildMassLoginAlertPoke", "guildMassLoginCooldownSec", "guildMassLoginThreshold", "guildMassLoginWindowSec", "host", "huntedDeathPokeEnabled", "huntedGuildDeathPokeEnabled", "huntedListChannelIds", "huntedLoginAlertCooldownSec", "huntedLoginAlertEnabled", "huntedLoginAlertMessage", "huntedLoginAlertPoke", "huntedStatsChannelId", "id", "isEnabled", "lastConnectedAt", "lastError", "maxChannelDescriptionLength", "name", "nickname", "noDescriptionServerGroupId", "offlineServerGroupId", "onlineServerGroupId", "password", "queryPort", "removeOldStatusGroups", "renderChannelsEnabled", "renderIntervalSec", "serverPort", "showGuildNameInLists", "showUpdatedAtInDescriptions", "updatedAt", "useBbcodeColors", "username", "virtualServerId", "welcomeMessage") SELECT "afkChannelId", "allowedAfkServerGroups", "allowedMasspokeServerGroups", "autoMoveAfkOnIdle", "autoMoveAfkOnIdleDelayMin", "autoMoveAfkOnMicMute", "autoMoveAfkOnMicMuteDelayMin", "autoMoveAfkOnOutputMute", "autoMoveAfkOnOutputMuteDelaySec", "claimedRespawnsChannelId", "connectionStatus", "createdAt", "deathHistoryChannelId", "deathPokeBurstSize", "deathPokeCooldownSec", "deathPokeEnabled", "descriptionParserEnabled", "descriptionRegex", "friendDeathPokeEnabled", "friendGuildDeathPokeEnabled", "friendListChannelIds", "friendStatsChannelId", "guildMassLoginAlertEnabled", "guildMassLoginAlertMessage", "guildMassLoginAlertPoke", "guildMassLoginCooldownSec", "guildMassLoginThreshold", "guildMassLoginWindowSec", "host", "huntedDeathPokeEnabled", "huntedGuildDeathPokeEnabled", "huntedListChannelIds", "huntedLoginAlertCooldownSec", "huntedLoginAlertEnabled", "huntedLoginAlertMessage", "huntedLoginAlertPoke", "huntedStatsChannelId", "id", "isEnabled", "lastConnectedAt", "lastError", "maxChannelDescriptionLength", "name", "nickname", "noDescriptionServerGroupId", "offlineServerGroupId", "onlineServerGroupId", "password", "queryPort", "removeOldStatusGroups", "renderChannelsEnabled", "renderIntervalSec", "serverPort", "showGuildNameInLists", "showUpdatedAtInDescriptions", "updatedAt", "useBbcodeColors", "username", "virtualServerId", "welcomeMessage" FROM "Ts3Server";
DROP TABLE "Ts3Server";
ALTER TABLE "new_Ts3Server" RENAME TO "Ts3Server";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "CharacterPresence_ts3ServerId_isOnline_idx" ON "CharacterPresence"("ts3ServerId", "isOnline");

-- CreateIndex
CREATE UNIQUE INDEX "CharacterPresence_ts3ServerId_characterName_key" ON "CharacterPresence"("ts3ServerId", "characterName");
