import { prisma } from "@suite/database/client";
import { TibiaKillStatisticsScraper } from "@suite/tibia-core/services/TibiaKillStatisticsScraper.js";
import type { Logger } from "pino";

export class DeathFeedEngine {
  private readonly logger: Logger;
  private readonly scraper = new TibiaKillStatisticsScraper();
  private readonly seen = new Set<string>();

  constructor(logger: Logger) {
    this.logger = logger;
  }

  async pollWorld(world: string, ts3ServerId: string) {
    const deaths = await this.scraper.getWorldDeaths(world);

    const alerts: string[] = [];

    const watchlist = await prisma.watchlistEntry.findMany({
      where: {
        ts3ServerId,
        isEnabled: true,
      },
    });

    const watchedNames = new Set(
      watchlist.map((w) => w.name.toLowerCase())
    );

    for (const death of deaths) {
      const key = `${death.characterName}:${death.deathAt.toISOString()}`;

      if (this.seen.has(key)) continue;
      this.seen.add(key);

      if (!watchedNames.has(death.characterName.toLowerCase())) continue;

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
          category: "WORLD_FEED",
        },
      });

      const message = `[Death] ${death.characterName} morreu lvl ${
        death.level ?? "?"
      } para ${death.killedBy ?? "desconhecido"}`;

      alerts.push(message);

      this.logger.info(
        { char: death.characterName, deathAt: death.deathAt },
        "Death detectada via Kill Statistics"
      );
    }

    return alerts;
  }
}