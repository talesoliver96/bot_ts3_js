import { z } from "zod";

export const createWatchlistEntrySchema = z.object({
  ts3ServerId: z.string().min(1),
  type: z.enum([
    "FRIEND_PLAYER",
    "HUNTED_PLAYER",
    "FRIEND_GUILD",
    "HUNTED_GUILD",
    "PRIORITY_PLAYER",
    "NEUTRAL_PLAYER",
  ]),
  name: z.string().min(2),
  label: z.string().optional(),
  world: z.string().optional(),
  guildName: z.string().optional(),
  isEnabled: z.boolean().default(true),
});

export type CreateWatchlistEntryInput = z.infer<typeof createWatchlistEntrySchema>;