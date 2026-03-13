import { prisma } from "@suite/database/client";
import type { Logger } from "pino";

type SnapshotCharacter = {
  name: string;
  level?: number;
  vocation?: string;
  world?: string;
  status?: "online" | "offline";
};

type SnapshotGuild = {
  name: string;
  world?: string;
  onlineCount: number;
  members: Array<{
    name: string;
    level?: number;
    vocation?: string;
    status?: "online" | "offline";
  }>;
};

type Snapshot = {
  friendCharacters: SnapshotCharacter[];
  huntedCharacters: SnapshotCharacter[];
  friendGuilds: SnapshotGuild[];
  huntedGuilds: SnapshotGuild[];
};

export type RuntimeAlert = {
  message: string;
  poke: boolean;
  privateMessage: boolean;
};

export class LoginAlertEngine {
  private readonly logger?: Logger;

  private readonly previousHuntedOnline = new Map<string, Set<string>>();
  private readonly previousGuildOnline = new Map<string, Map<string, Set<string>>>();

  private readonly huntedCooldowns = new Map<string, number>();
  private readonly guildMassLoginEvents = new Map<string, number[]>();
  private readonly guildMassCooldowns = new Map<string, number>();

  private readonly initializedServers = new Set<string>();

  constructor(logger?: Logger) {
    this.logger = logger;
  }

  async processSnapshot(ts3ServerId: string, snapshot: Snapshot): Promise<RuntimeAlert[]> {
    const alerts: RuntimeAlert[] = [];

    const server = await prisma.ts3Server.findUnique({
      where: { id: ts3ServerId },
    });

    if (!server) return alerts;

    const now = Date.now();

    const currentHuntedOnline = new Set(
      snapshot.huntedCharacters
        .filter((c) => c.status === "online")
        .map((c) => c.name.toLowerCase())
    );

    const guildMap = new Map<string, SnapshotGuild>();
    for (const guild of snapshot.friendGuilds) guildMap.set(guild.name, guild);
    for (const guild of snapshot.huntedGuilds) {
      if (!guildMap.has(guild.name)) guildMap.set(guild.name, guild);
    }

    const currentGuildOnlineMap = new Map<string, Set<string>>();
    for (const [guildName, guild] of guildMap.entries()) {
      currentGuildOnlineMap.set(
        guildName,
        new Set(
          guild.members
            .filter((m) => m.status === "online")
            .map((m) => m.name.toLowerCase())
        )
      );
    }

    // primeira execução: aquece baseline e não alerta backlog
    if (!this.initializedServers.has(ts3ServerId)) {
      this.previousHuntedOnline.set(ts3ServerId, currentHuntedOnline);
      this.previousGuildOnline.set(ts3ServerId, currentGuildOnlineMap);
      this.initializedServers.add(ts3ServerId);

      this.logger?.info({ ts3ServerId }, "Baseline de login alert inicializada");
      return alerts;
    }

    const previousHuntedOnline =
      this.previousHuntedOnline.get(ts3ServerId) ?? new Set<string>();

    if (server.huntedLoginAlertEnabled) {
      for (const hunted of snapshot.huntedCharacters) {
        if (hunted.status !== "online") continue;

        const lower = hunted.name.toLowerCase();
        const wasOnline = previousHuntedOnline.has(lower);

        if (!wasOnline) {
          const cooldownKey = `${ts3ServerId}:${lower}`;
          const blockedUntil = this.huntedCooldowns.get(cooldownKey) ?? 0;

          if (blockedUntil <= now) {
            alerts.push({
              message: `[Hunted Login] ${hunted.name} logou${hunted.level ? ` lvl ${hunted.level}` : ""}${hunted.vocation ? ` (${hunted.vocation})` : ""}`,
              poke: server.huntedLoginAlertPoke,
              privateMessage: server.huntedLoginAlertMessage,
            });

            this.huntedCooldowns.set(
              cooldownKey,
              now + server.huntedLoginAlertCooldownSec * 1000
            );
          }
        }
      }
    }

    const previousGuildOnlineMap =
      this.previousGuildOnline.get(ts3ServerId) ?? new Map<string, Set<string>>();

    if (server.guildMassLoginAlertEnabled) {
      for (const [guildName, currentOnline] of currentGuildOnlineMap.entries()) {
        const previousOnline = previousGuildOnlineMap.get(guildName) ?? new Set<string>();

        const newLogins = [...currentOnline].filter((name) => !previousOnline.has(name));

        if (newLogins.length > 0) {
          const eventKey = `${ts3ServerId}:${guildName}`;
          const existingEvents = this.guildMassLoginEvents.get(eventKey) ?? [];

          const filteredEvents = existingEvents.filter(
            (timestamp) => timestamp > now - server.guildMassLoginWindowSec * 1000
          );

          for (let i = 0; i < newLogins.length; i++) {
            filteredEvents.push(now);
          }

          this.guildMassLoginEvents.set(eventKey, filteredEvents);

          const blockedUntil = this.guildMassCooldowns.get(eventKey) ?? 0;

          if (
            filteredEvents.length >= server.guildMassLoginThreshold &&
            blockedUntil <= now
          ) {
            alerts.push({
              message: `[Mass Login] ${guildName} teve ${filteredEvents.length} logins em ${server.guildMassLoginWindowSec}s`,
              poke: server.guildMassLoginAlertPoke,
              privateMessage: server.guildMassLoginAlertMessage,
            });

            this.guildMassCooldowns.set(
              eventKey,
              now + server.guildMassLoginCooldownSec * 1000
            );

            this.guildMassLoginEvents.set(eventKey, []);
          }
        }
      }
    }

    this.previousHuntedOnline.set(ts3ServerId, currentHuntedOnline);
    this.previousGuildOnline.set(ts3ServerId, currentGuildOnlineMap);

    if (alerts.length) {
      this.logger?.info({ ts3ServerId, alerts }, "Login alerts gerados");
    }

    return alerts;
  }
}