import { prisma } from "@suite/database/client";
import { TibiaDataService } from "@suite/tibia-core/services/TibiaDataService.js";
import type { Logger } from "pino";

export class WatchEngine {
  private readonly logger: Logger;
  private readonly tibia = new TibiaDataService();

  constructor(logger: Logger) {
    this.logger = logger;
  }

  async buildServerSnapshot(ts3ServerId: string) {
    const entries = await prisma.watchlistEntry.findMany({
      where: {
        ts3ServerId,
        isEnabled: true,
      },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });

    const friendPlayers = entries.filter((e) => e.type === "FRIEND_PLAYER");
    const huntedPlayers = entries.filter((e) => e.type === "HUNTED_PLAYER");
    const friendGuildEntries = entries.filter((e) => e.type === "FRIEND_GUILD");
    const huntedGuildEntries = entries.filter((e) => e.type === "HUNTED_GUILD");

    const worlds = [...new Set(entries.map((e) => e.world).filter(Boolean))] as string[];
    const worldOnlineMap: Record<string, any[]> = {};

    for (const world of worlds) {
      const players = await this.tibia.getWorldOnlineList(world);
      worldOnlineMap[world] = players;
    }

    const friendCharacters = [];
    const huntedCharacters = [];

    for (const entry of friendPlayers) {
      const worldPlayers = worldOnlineMap[entry.world ?? ""] ?? [];
      const online = worldPlayers.find(
        (p) => String(p.name).toLowerCase() === String(entry.name).toLowerCase()
      );

      const base = await this.tibia.getCharacter(entry.name);

      if (base) {
        friendCharacters.push({
          ...base,
          status: online ? "online" : "offline",
          level: online?.level ?? base.level,
          vocation: online?.vocation ?? base.vocation,
        });
      }
    }

    for (const entry of huntedPlayers) {
      const worldPlayers = worldOnlineMap[entry.world ?? ""] ?? [];
      const online = worldPlayers.find(
        (p) => String(p.name).toLowerCase() === String(entry.name).toLowerCase()
      );

      const base = await this.tibia.getCharacter(entry.name);

      if (base) {
        huntedCharacters.push({
          ...base,
          status: online ? "online" : "offline",
          level: online?.level ?? base.level,
          vocation: online?.vocation ?? base.vocation,
        });
      }
    }

    const friendGuilds = [];
    for (const entry of friendGuildEntries) {
      const guild = await this.tibia.getGuild(entry.name);
      if (guild) friendGuilds.push(guild);
    }

    const huntedGuilds = [];
    for (const entry of huntedGuildEntries) {
      const guild = await this.tibia.getGuild(entry.name);
      if (guild) huntedGuilds.push(guild);
    }

    const recentDeaths = await prisma.characterDeathEvent.findMany({
      where: { ts3ServerId },
      orderBy: { deathAt: "desc" },
      take: 20,
    });

    this.logger.info(
      {
        friendPlayers: friendCharacters.length,
        huntedPlayers: huntedCharacters.length,
        friendGuilds: friendGuilds.length,
        huntedGuilds: huntedGuilds.length,
      },
      "Snapshot gerado"
    );

    return {
      friendCharacters,
      huntedCharacters,
      friendGuilds,
      huntedGuilds,
      recentDeaths,
    };
  }
}