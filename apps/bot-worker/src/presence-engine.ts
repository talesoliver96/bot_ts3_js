import { prisma } from "@suite/database/client";
import type { Logger } from "pino";

type SnapshotCharacter = {
  name: string;
  world?: string;
  status?: "online" | "offline";
};

type SnapshotGuild = {
  name: string;
  world?: string;
  members: Array<{
    name: string;
    status?: "online" | "offline";
  }>;
};

type Snapshot = {
  friendCharacters: SnapshotCharacter[];
  huntedCharacters: SnapshotCharacter[];
  friendGuilds: SnapshotGuild[];
  huntedGuilds: SnapshotGuild[];
};

export class PresenceEngine {
  private readonly logger?: Logger;

  constructor(logger?: Logger) {
    this.logger = logger;
  }

  async syncSnapshot(ts3ServerId: string, snapshot: Snapshot) {
    const seen = new Map<string, { world?: string; isOnline: boolean }>();
    const now = new Date();

    const addChar = (name?: string, world?: string, status?: "online" | "offline") => {
      if (!name) return;
      seen.set(name.toLowerCase(), {
        world,
        isOnline: status === "online",
      });
    };

    for (const char of snapshot.friendCharacters) {
      addChar(char.name, char.world, char.status);
    }

    for (const char of snapshot.huntedCharacters) {
      addChar(char.name, char.world, char.status);
    }

    for (const guild of snapshot.friendGuilds) {
      for (const member of guild.members) {
        addChar(member.name, guild.world, member.status);
      }
    }

    for (const guild of snapshot.huntedGuilds) {
      for (const member of guild.members) {
        addChar(member.name, guild.world, member.status);
      }
    }

    for (const [lowerName, info] of seen.entries()) {
      const existing = await prisma.characterPresence.findUnique({
        where: {
          ts3ServerId_characterName: {
            ts3ServerId,
            characterName: lowerName,
          },
        },
      }).catch(() => null);

      if (!existing) {
        await prisma.characterPresence.create({
          data: {
            ts3ServerId,
            characterName: lowerName,
            world: info.world ?? null,
            firstSeenAt: now,
            lastSeenAt: now,
            isOnline: info.isOnline,
          },
        });
        continue;
      }

      // se estava offline e voltou online, reinicia contador
      if (!existing.isOnline && info.isOnline) {
        await prisma.characterPresence.update({
          where: { id: existing.id },
          data: {
            firstSeenAt: now,
            lastSeenAt: now,
            isOnline: true,
            world: info.world ?? existing.world,
          },
        });
        continue;
      }

      // se continua online, só atualiza lastSeenAt
      if (existing.isOnline && info.isOnline) {
        await prisma.characterPresence.update({
          where: { id: existing.id },
          data: {
            lastSeenAt: now,
            world: info.world ?? existing.world,
          },
        });
        continue;
      }

      // se ficou offline
      if (existing.isOnline && !info.isOnline) {
        await prisma.characterPresence.update({
          where: { id: existing.id },
          data: {
            lastSeenAt: now,
            isOnline: false,
            world: info.world ?? existing.world,
          },
        });
      }
    }

    this.logger?.info({ ts3ServerId, tracked: seen.size }, "Presence sync concluido");
  }

  async getPresenceMap(ts3ServerId: string) {
    const rows = await prisma.characterPresence.findMany({
      where: { ts3ServerId },
    });

    const map = new Map<
      string,
      { firstSeenAt: Date; lastSeenAt: Date; isOnline: boolean; world?: string | null }
    >();

    for (const row of rows) {
      map.set(row.characterName.toLowerCase(), {
        firstSeenAt: row.firstSeenAt,
        lastSeenAt: row.lastSeenAt,
        isOnline: row.isOnline,
        world: row.world,
      });
    }

    return map;
  }

  async warmBaseline(ts3ServerId: string, snapshot: Snapshot) {
    await this.syncSnapshot(ts3ServerId, snapshot);
    this.logger?.info({ ts3ServerId }, "Baseline de presence aquecida");
  }
}