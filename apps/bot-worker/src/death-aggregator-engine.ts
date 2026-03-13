import { prisma } from "@suite/database/client";
import { TibiaKillStatisticsScraper } from "@suite/tibia-core/services/TibiaKillStatisticsScraper.js";
import { TibiaDeathScraper } from "@suite/tibia-core/services/TibiaDeathScraper.js";
import type { Logger } from "pino";

type ClassifiedDeath =
  | { type: "friend_player"; label: "Friend Death"; name: string }
  | { type: "hunted_player"; label: "Hunted Death"; name: string }
  | { type: "friend_guild_member"; label: "Friend Guild Death"; name: string; guildName: string }
  | { type: "hunted_guild_member"; label: "Hunted Guild Death"; name: string; guildName: string };

export class DeathAggregatorEngine {
  private readonly logger?: Logger;
  private readonly killStats = new TibiaKillStatisticsScraper();
  private readonly charDeaths = new TibiaDeathScraper();
  private readonly memory = new Set<string>();

  constructor(logger?: Logger) {
    this.logger = logger;
  }

  async poll(ts3ServerId: string, world: string) {
    const alerts: string[] = [];

    const server = await prisma.ts3Server.findUnique({
      where: { id: ts3ServerId },
    });

    if (!server || !server.deathPokeEnabled) {
      return alerts;
    }

    const watchlist = await prisma.watchlistEntry.findMany({
      where: { ts3ServerId, isEnabled: true },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });

const friendPlayers: Set<string> = new Set(
  watchlist
    .filter((w) => w.type === "FRIEND_PLAYER")
    .map((w) => String(w.name).toLowerCase())
);

const huntedPlayers: Set<string> = new Set(
  watchlist
    .filter((w) => w.type === "HUNTED_PLAYER")
    .map((w) => String(w.name).toLowerCase())
);

    const friendGuildNames = watchlist
      .filter((w) => w.type === "FRIEND_GUILD")
      .map((w) => w.name);

    const huntedGuildNames = watchlist
      .filter((w) => w.type === "HUNTED_GUILD")
      .map((w) => w.name);

    const friendGuildMembers = new Map<string, string>();
    const huntedGuildMembers = new Map<string, string>();

    const { TibiaDataService } = await import("@suite/tibia-core/services/TibiaDataService.js");
    const tibia = new TibiaDataService();

    for (const guildName of friendGuildNames) {
      try {
        const guild = await tibia.getGuild(guildName);
        if (!guild) continue;

        for (const member of guild.members) {
          friendGuildMembers.set(member.name.toLowerCase(), guild.name);
        }
      } catch (err) {
        this.logger?.warn(
          { err, guildName },
          "Erro ao resolver membros de guild friend"
        );
      }
    }

    for (const guildName of huntedGuildNames) {
      try {
        const guild = await tibia.getGuild(guildName);
        if (!guild) continue;

        for (const member of guild.members) {
          huntedGuildMembers.set(member.name.toLowerCase(), guild.name);
        }
      } catch (err) {
        this.logger?.warn(
          { err, guildName },
          "Erro ao resolver membros de guild hunted"
        );
      }
    }

    const classifyDeath = (name: string): ClassifiedDeath | null => {
      const lower = name.toLowerCase();

      if (friendPlayers.has(lower) && server.friendDeathPokeEnabled) {
        return { type: "friend_player", label: "Friend Death", name };
      }

      if (huntedPlayers.has(lower) && server.huntedDeathPokeEnabled) {
        return { type: "hunted_player", label: "Hunted Death", name };
      }

      if (friendGuildMembers.has(lower) && server.friendGuildDeathPokeEnabled) {
        return {
          type: "friend_guild_member",
          label: "Friend Guild Death",
          name,
          guildName: friendGuildMembers.get(lower)!,
        };
      }

      if (huntedGuildMembers.has(lower) && server.huntedGuildDeathPokeEnabled) {
        return {
          type: "hunted_guild_member",
          label: "Hunted Guild Death",
          name,
          guildName: huntedGuildMembers.get(lower)!,
        };
      }

      return null;
    };

    // 1) World feed rápido
    const worldDeaths = await this.killStats.getWorldDeaths(world);

    for (const death of worldDeaths) {
      const classification = classifyDeath(death.characterName);
      if (!classification) continue;

      const dedupeKey = `${death.characterName.toLowerCase()}-${death.deathAt.getTime()}-${death.killedBy ?? ""}`;
      if (this.memory.has(dedupeKey)) continue;
      this.memory.add(dedupeKey);

      const exists = await prisma.characterDeathEvent.findFirst({
        where: {
          ts3ServerId,
          characterName: death.characterName,
          deathAt: death.deathAt,
        },
      });

      if (exists) continue;

      await prisma.characterDeathEvent.create({
        data: {
          ts3ServerId,
          characterName: death.characterName,
          deathAt: death.deathAt,
          level: death.level ?? null,
          killedBy: death.killedBy ?? null,
          category: classification.type.toUpperCase(),
          isNotified: true,
        },
      });

      const suffix =
        "guildName" in classification ? ` [${classification.guildName}]` : "";

      alerts.push(
        `[${classification.label}] ${death.characterName}${suffix} morreu lvl ${death.level ?? "?"} para ${death.killedBy ?? "desconhecido"}`
      );
    }

    // 2) Character fallback controlado
    // Só para players individuais friend/hunted.
    // Não varre todos os membros de guild para evitar 403 e excesso de requests.
const fallbackNames = new Set<string>([
  ...Array.from(friendPlayers as Set<string>),
  ...Array.from(huntedPlayers as Set<string>),
]);

    for (const lowerName of fallbackNames) {
      try {
        const deaths = await this.charDeaths.getRecentDeaths(lowerName);
        if (!deaths?.length) continue;

        const latest = deaths.reduce((latest, current) => {
          return current.deathAt > latest.deathAt ? current : latest;
        });

        const classification = classifyDeath(latest.characterName);
        if (!classification) continue;

        const dedupeKey = `${latest.characterName.toLowerCase()}-${latest.deathAt.getTime()}-${latest.killedBy ?? ""}`;
        if (this.memory.has(dedupeKey)) continue;
        this.memory.add(dedupeKey);

        const exists = await prisma.characterDeathEvent.findFirst({
          where: {
            ts3ServerId,
            characterName: latest.characterName,
            deathAt: latest.deathAt,
          },
        });

        if (exists) continue;

        await prisma.characterDeathEvent.create({
          data: {
            ts3ServerId,
            characterName: latest.characterName,
            deathAt: latest.deathAt,
            level: latest.level ?? null,
            killedBy: latest.killedBy ?? null,
            category: `${classification.type.toUpperCase()}_CHAR`,
            isNotified: true,
          },
        });

        const suffix =
          "guildName" in classification ? ` [${classification.guildName}]` : "";

        alerts.push(
          `[${classification.label}] ${latest.characterName}${suffix} morreu lvl ${latest.level ?? "?"} para ${latest.killedBy ?? "desconhecido"}`
        );
      } catch (err) {
        this.logger?.warn(
          { err, character: lowerName },
          "Erro ao verificar death via character page"
        );
      }
    }

    if (alerts.length) {
      this.logger?.info({ alerts }, "Deaths detectadas pelo aggregator");
    }

    return alerts;
  }
}