import { prisma } from "@suite/database/client";
import { TibiaDeathScraper } from "@suite/tibia-core/services/TibiaDeathScraper.js";
import type { Logger } from "pino";

type CharacterStatus = {
  name: string;
  world?: string;
  status?: "online" | "offline";
};

type Snapshot = {
  friendCharacters: CharacterStatus[];
  huntedCharacters: CharacterStatus[];
};

export class DeathEngine {
  private readonly logger: Logger;
  private readonly scraper = new TibiaDeathScraper();
  private readonly initializedCharacters = new Set<string>();

  constructor(logger: Logger) {
    this.logger = logger;
  }

  async processSnapshot(ts3ServerId: string, snapshot: Snapshot) {
    const server = await prisma.ts3Server.findUnique({
      where: { id: ts3ServerId },
    });

    if (!server || !server.deathPokeEnabled) {
      this.logger.info({ ts3ServerId }, "Death poke desativado ou servidor ausente");
      return [];
    }

    const alerts: Array<{ type: "friend" | "hunted"; message: string }> = [];

    const checkList = async (
      list: CharacterStatus[],
      type: "friend" | "hunted",
      enabled: boolean
    ) => {
      if (!enabled) {
        this.logger.info({ ts3ServerId, type }, "Categoria de death poke desativada");
        return;
      }

      for (const char of list) {
        const initKey = `${ts3ServerId}:${type}:${char.name.toLowerCase()}`;

        this.logger.info(
          { ts3ServerId, type, char: char.name },
          "Verificando deaths do personagem"
        );

        const deaths = await this.scraper.getRecentDeaths(char.name);

        if (!deaths.length) {
          this.logger.info({ char: char.name }, "Nenhuma death encontrada");
          continue;
        }

        this.logger.info(
          {
            char: char.name,
            totalDeaths: deaths.length,
            latestDeathAt: deaths[0]?.deathAt?.toISOString(),
          },
          "Deaths encontradas para o personagem"
        );

        const existing = await prisma.characterDeathEvent.findMany({
          where: {
            ts3ServerId,
            characterName: char.name,
          },
          select: {
            deathAt: true,
          },
        });

        const existingKeys = new Set(
          existing.map((item) => item.deathAt.toISOString())
        );

        const unseenDeaths = deaths.filter(
          (death) => !existingKeys.has(death.deathAt.toISOString())
        );

        // Primeiro ciclo do personagem: apenas sincroniza histórico, sem poke
        if (!this.initializedCharacters.has(initKey)) {
          this.initializedCharacters.add(initKey);

          if (unseenDeaths.length > 0) {
            this.logger.info(
              {
                char: char.name,
                unseenDeaths: unseenDeaths.length,
              },
              "Primeira sincronizacao do personagem: gravando deaths antigas sem poke"
            );

            for (const death of unseenDeaths) {
              await prisma.characterDeathEvent.create({
                data: {
                  ts3ServerId,
                  characterName: char.name,
                  world: char.world ?? null,
                  deathAt: death.deathAt,
                  level: death.level ?? null,
                  killedBy: death.killedBy ?? null,
                  reason: death.reason ?? null,
                  category: type.toUpperCase(),
                  isNotified: false,
                },
              });
            }
          }

          continue;
        }

        if (!unseenDeaths.length) {
          this.logger.info({ char: char.name }, "Nenhuma death nova encontrada");
          continue;
        }

        // Processa da mais antiga para a mais nova
        const sortedUnseen = [...unseenDeaths].sort(
          (a, b) => a.deathAt.getTime() - b.deathAt.getTime()
        );

        for (const death of sortedUnseen) {
          await prisma.characterDeathEvent.create({
            data: {
              ts3ServerId,
              characterName: char.name,
              world: char.world ?? null,
              deathAt: death.deathAt,
              level: death.level ?? null,
              killedBy: death.killedBy ?? null,
              reason: death.reason ?? null,
              category: type.toUpperCase(),
              isNotified: true,
            },
          });

          const message =
            type === "friend"
              ? `[Friend Death] ${char.name} morreu lvl ${death.level ?? "?"} para ${death.killedBy ?? "desconhecido"}`
              : `[Hunted Death] ${char.name} morreu lvl ${death.level ?? "?"} para ${death.killedBy ?? "desconhecido"}`;

          alerts.push({ type, message });

          this.logger.info(
            {
              char: char.name,
              deathAt: death.deathAt.toISOString(),
              killedBy: death.killedBy,
              message,
            },
            "Death nova registrada e alerta gerado"
          );
        }
      }
    };

    await checkList(snapshot.friendCharacters, "friend", server.friendDeathPokeEnabled);
    await checkList(snapshot.huntedCharacters, "hunted", server.huntedDeathPokeEnabled);

    if (alerts.length > 0) {
      this.logger.info({ ts3ServerId, alerts }, "Deaths confirmadas por scraping");
    } else {
      this.logger.info({ ts3ServerId }, "Nenhuma death nova confirmada");
    }

    return alerts;
  }
}