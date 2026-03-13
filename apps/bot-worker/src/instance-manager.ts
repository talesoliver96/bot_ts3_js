import { prisma } from "@suite/database/client";
import { Ts3BotService } from "@suite/ts3-core/client/Ts3BotService.js";
import { WatchEngine } from "./watch-engine.js";
import { DeathEngine } from "./death-engine.js";
import type { Logger } from "pino";
import { DeathFeedEngine } from "./death-feed-engine.js";
import { LoginAlertEngine } from "./login-alert-engine.js";
import { DeathAggregatorEngine } from "./death-aggregator-engine.js";
import { PresenceEngine } from "./presence-engine.js";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class InstanceManager {
  private readonly deathAggregator = new DeathAggregatorEngine(this.logger);
  private readonly logger: Logger;
  private readonly runtimes = new Map<string, Ts3BotService>();
  private readonly watchEngine: WatchEngine;
  private readonly deathEngine: DeathEngine;
  private readonly deathFeed = new DeathFeedEngine(this.logger);
  private readonly loginAlertEngine: LoginAlertEngine;
  private readonly presenceEngine: PresenceEngine;

  constructor(logger: Logger) {
    this.logger = logger;
    this.watchEngine = new WatchEngine(logger);
    this.deathEngine = new DeathEngine(logger);
    this.loginAlertEngine = new LoginAlertEngine(logger);
    this.presenceEngine = new PresenceEngine(logger);
  }

  async start() {
    await this.reload();
  }

  async reload() {
    this.logger.info("Recarregando instancias TS3...");

    const oldRuntimes = Array.from(this.runtimes.values());
    this.runtimes.clear();

    for (const runtime of oldRuntimes) {
      try {
        await runtime.disconnect();
      } catch (error: any) {
        this.logger.warn(
          { errorMessage: error?.message, errorStack: error?.stack },
          "Falha ao desconectar runtime antigo"
        );
      }
    }

    await sleep(1500);

    const servers = await prisma.ts3Server.findMany({
      where: { isEnabled: true },
      orderBy: { createdAt: "asc" },
    });

    this.logger.info({ count: servers.length }, "Carregando instancias TS3 ativas...");

    const errors: Array<{ id: string; name: string; error: string }> = [];

    for (const server of servers) {
      try {
        await prisma.ts3Server.update({
          where: { id: server.id },
          data: {
            connectionStatus: "CONNECTING",
            lastError: null,
          },
        });

        const runtime = new Ts3BotService({
          host: server.host,
          queryPort: server.queryPort,
          serverPort: server.serverPort ?? undefined,
          username: server.username,
          password: server.password,
          nickname: server.nickname,
          virtualServerId: server.virtualServerId,
          welcomeMessage: server.welcomeMessage ?? undefined,
          afkChannelId: server.afkChannelId ?? undefined,
          allowedMasspokeServerGroups: server.allowedMasspokeServerGroups ?? undefined,
          allowedAfkServerGroups: server.allowedAfkServerGroups ?? undefined,

          autoMoveAfkOnOutputMute: server.autoMoveAfkOnOutputMute,
          autoMoveAfkOnOutputMuteDelaySec: server.autoMoveAfkOnOutputMuteDelaySec,
          autoMoveAfkOnMicMute: server.autoMoveAfkOnMicMute,
          autoMoveAfkOnMicMuteDelayMin: server.autoMoveAfkOnMicMuteDelayMin,
          autoMoveAfkOnIdle: server.autoMoveAfkOnIdle,
          autoMoveAfkOnIdleDelayMin: server.autoMoveAfkOnIdleDelayMin,

          friendListChannelIds: server.friendListChannelIds ?? undefined,
          huntedListChannelIds: server.huntedListChannelIds ?? undefined,
          friendStatsChannelId: server.friendStatsChannelId ?? undefined,
          huntedStatsChannelId: server.huntedStatsChannelId ?? undefined,
          claimedRespawnsChannelId: server.claimedRespawnsChannelId ?? undefined,

          renderChannelsEnabled: server.renderChannelsEnabled,
          renderIntervalSec: server.renderIntervalSec,
          maxChannelDescriptionLength: server.maxChannelDescriptionLength,

          deathPokeEnabled: server.deathPokeEnabled,
          friendDeathPokeEnabled: server.friendDeathPokeEnabled,
          huntedDeathPokeEnabled: server.huntedDeathPokeEnabled,
          deathPokeBurstSize: server.deathPokeBurstSize,
          deathPokeCooldownSec: server.deathPokeCooldownSec,

          deathHistoryChannelId: server.deathHistoryChannelId ?? undefined,

          descriptionParserEnabled: server.descriptionParserEnabled,
          onlineServerGroupId: server.onlineServerGroupId ?? undefined,
          offlineServerGroupId: server.offlineServerGroupId ?? undefined,
          noDescriptionServerGroupId: server.noDescriptionServerGroupId ?? undefined,
          removeOldStatusGroups: server.removeOldStatusGroups,
          descriptionRegex: server.descriptionRegex ?? undefined,
          useBbcodeColors: server.useBbcodeColors,
          showGuildNameInLists: server.showGuildNameInLists,
          showUpdatedAtInDescriptions: server.showUpdatedAtInDescriptions,

                    getSnapshot: async () => {
            const snapshot = await this.watchEngine.buildServerSnapshot(server.id);

            await this.presenceEngine.syncSnapshot(server.id, snapshot);

            const deathAlerts = await this.deathAggregator.poll(server.id, "Jadebra");
            if (deathAlerts.length > 0) {
              await runtime.broadcastRuntimeAlerts(
                deathAlerts.map((message) => ({
                  message,
                  poke: true,
                  privateMessage: false,
                }))
              );
            }

            const loginAlerts = await this.loginAlertEngine.processSnapshot(server.id, snapshot);
            if (loginAlerts.length > 0) {
              await runtime.broadcastRuntimeAlerts(loginAlerts);
            }

            return snapshot;
          },

          logger: this.logger.child({
            instanceId: server.id,
            instanceName: server.name,
          }),

          
        });

        

        await runtime.connect();
        await runtime.bootstrap();

        setInterval(async () => {
  const worlds = ["Jadebra"];

  for (const world of worlds) {
    const alerts = await this.deathFeed.pollWorld(world, server.id);

    if (alerts.length > 0) {
      await runtime.enqueueDeathPokes(alerts);
    }
  }
}, 10000);

setInterval(async () => {
  const alerts = await this.deathAggregator.poll(server.id, "Jadebra");

  if (alerts.length) {
    await runtime.enqueueDeathPokes(alerts);
  }
}, 5000);

        this.runtimes.set(server.id, runtime);

        await prisma.ts3Server.update({
          where: { id: server.id },
          data: {
            connectionStatus: "CONNECTED",
            lastConnectedAt: new Date(),
            lastError: null,
          },
        });
      } catch (error: any) {
        const message = error?.message ?? error?.msg ?? "Erro desconhecido";

        errors.push({
          id: server.id,
          name: server.name,
          error: message,
        });

        await prisma.ts3Server.update({
          where: { id: server.id },
          data: {
            connectionStatus: "ERROR",
            lastError: message,
          },
        });

        this.logger.error(
          {
            instanceId: server.id,
            instanceName: server.name,
            errorMessage: error?.message,
            errorMsg: error?.msg,
            errorStack: error?.stack,
          },
          "Falha ao inicializar instancia"
        );
      }

      
    }

    this.logger.info(
      { instances: this.runtimes.size, errors: errors.length },
      "Reload de instancias concluido."
    );

    

    return {
      ok: errors.length === 0,
      instances: this.runtimes.size,
      errors,
    };
  }

  getRunningInstancesCount() {
    return this.runtimes.size;
  }
}