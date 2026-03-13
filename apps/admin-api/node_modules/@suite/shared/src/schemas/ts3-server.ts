import { z } from "zod";

export const createTs3ServerSchema = z.object({
  name: z.string().min(2),
  host: z.string().min(1),
  queryPort: z.coerce.number().int().positive(),
  serverPort: z.coerce.number().int().positive().optional().nullable(),
  nickname: z.string().min(1),
  username: z.string().min(1),
  password: z.string().min(1),
  virtualServerId: z.coerce.number().int().positive().default(1),
  welcomeMessage: z.string().optional().nullable(),
  afkChannelId: z.string().optional().nullable(),
  allowedMasspokeServerGroups: z.string().optional().nullable(),
  allowedAfkServerGroups: z.string().optional().nullable(),

  autoMoveAfkOnOutputMute: z.boolean().default(false),
  autoMoveAfkOnOutputMuteDelaySec: z.coerce.number().int().min(0).default(0),
  autoMoveAfkOnMicMute: z.boolean().default(false),
  autoMoveAfkOnMicMuteDelayMin: z.coerce.number().int().min(0).default(30),
  autoMoveAfkOnIdle: z.boolean().default(false),
  autoMoveAfkOnIdleDelayMin: z.coerce.number().int().min(0).default(30),

  huntedLoginAlertEnabled: z.boolean().default(false),
  huntedLoginAlertPoke: z.boolean().default(true),
  huntedLoginAlertMessage: z.boolean().default(false),
  huntedLoginAlertCooldownSec: z.coerce.number().int().min(5).max(3600).default(120),

  guildMassLoginAlertEnabled: z.boolean().default(false),
  guildMassLoginAlertPoke: z.boolean().default(true),
  guildMassLoginAlertMessage: z.boolean().default(false),
  guildMassLoginThreshold: z.coerce.number().int().min(2).max(500).default(20),
  guildMassLoginWindowSec: z.coerce.number().int().min(5).max(3600).default(60),
  guildMassLoginCooldownSec: z.coerce.number().int().min(10).max(7200).default(300),

  friendListChannelIds: z.string().optional().nullable(),
  huntedListChannelIds: z.string().optional().nullable(),
  friendStatsChannelId: z.string().optional().nullable(),
  huntedStatsChannelId: z.string().optional().nullable(),
  claimedRespawnsChannelId: z.string().optional().nullable(),

  renderChannelsEnabled: z.boolean().default(false),
  renderIntervalSec: z.coerce.number().int().min(10).default(60),
  maxChannelDescriptionLength: z.coerce.number().int().min(500).default(7000),

  deathPokeEnabled: z.boolean().default(false),
  friendDeathPokeEnabled: z.boolean().default(true),
  huntedDeathPokeEnabled: z.boolean().default(true),
  deathPokeBurstSize: z.coerce.number().int().min(1).max(20).default(5),
  deathPokeCooldownSec: z.coerce.number().int().min(1).max(600).default(30),

  deathHistoryChannelId: z.string().optional().nullable(),

  friendGuildDeathPokeEnabled: z.boolean().default(true),
  huntedGuildDeathPokeEnabled: z.boolean().default(true),

  descriptionParserEnabled: z.boolean().default(false),
  onlineServerGroupId: z.string().optional().nullable(),
  offlineServerGroupId: z.string().optional().nullable(),
  noDescriptionServerGroupId: z.string().optional().nullable(),
  removeOldStatusGroups: z.boolean().default(true),
  descriptionRegex: z.string().optional().nullable(),
  useBbcodeColors: z.boolean().default(true),
  showGuildNameInLists: z.boolean().default(false),
  showUpdatedAtInDescriptions: z.boolean().default(true),

  welcomeMessageEnabled: z.boolean().default(true),
  welcomeAllowedServerGroups: z.string().optional().nullable(),
  botChatAllowedServerGroups: z.string().optional().nullable(),

  isEnabled: z.boolean().default(true),
});

export const updateTs3ServerSchema = createTs3ServerSchema.partial();

export type CreateTs3ServerInput = z.infer<typeof createTs3ServerSchema>;
export type UpdateTs3ServerInput = z.infer<typeof updateTs3ServerSchema>;