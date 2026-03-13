import { TeamSpeak } from "ts3-nodejs-library";
import type { Logger } from "pino";
import { ChannelRenderer } from "./ChannelRenderer.js";
import { MasspokeLimiter } from "./MasspokeLimiter.js";
import { StatusGroupSync } from "./StatusGroupSync.js";

type SnapshotCharacter = {
  name: string;
  world?: string;
  vocation?: string;
  level?: number;
  guildName?: string;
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

type RecentDeath = {
  characterName: string;
  deathAt: Date;
  level?: number | null;
  killedBy?: string | null;
  category: string;
};

type PresenceMap = Map<
  string,
  { firstSeenAt: Date; lastSeenAt: Date; isOnline: boolean; world?: string | null }
>;

type Options = {
  host: string;
  queryPort: number;
  serverPort?: number;
  username: string;
  password: string;
  nickname: string;
  virtualServerId: number;

  welcomeMessage?: string;
  welcomeMessageEnabled?: boolean;
  welcomeAllowedServerGroups?: string;
  botChatAllowedServerGroups?: string;

  afkChannelId?: string;
  allowedMasspokeServerGroups?: string;
  allowedAfkServerGroups?: string;

  autoMoveAfkOnOutputMute?: boolean;
  autoMoveAfkOnOutputMuteDelaySec?: number;
  autoMoveAfkOnMicMute?: boolean;
  autoMoveAfkOnMicMuteDelayMin?: number;
  autoMoveAfkOnIdle?: boolean;
  autoMoveAfkOnIdleDelayMin?: number;

  friendListChannelIds?: string;
  huntedListChannelIds?: string;
  friendStatsChannelId?: string;
  huntedStatsChannelId?: string;
  claimedRespawnsChannelId?: string;
  deathHistoryChannelId?: string;

  renderChannelsEnabled?: boolean;
  renderIntervalSec?: number;
  maxChannelDescriptionLength?: number;

  deathPokeEnabled?: boolean;
  friendDeathPokeEnabled?: boolean;
  huntedDeathPokeEnabled?: boolean;
  deathPokeBurstSize?: number;
  deathPokeCooldownSec?: number;

  descriptionParserEnabled?: boolean;
  onlineServerGroupId?: string;
  offlineServerGroupId?: string;
  noDescriptionServerGroupId?: string;
  removeOldStatusGroups?: boolean;
  descriptionRegex?: string;

  useBbcodeColors?: boolean;
  showGuildNameInLists?: boolean;
  showUpdatedAtInDescriptions?: boolean;

  logger: Logger;
  getSnapshot?: () => Promise<{
    friendCharacters: SnapshotCharacter[];
    huntedCharacters: SnapshotCharacter[];
    friendGuilds: SnapshotGuild[];
    huntedGuilds: SnapshotGuild[];
    recentDeaths: RecentDeath[];
    presenceMap?: PresenceMap;
  }>;
};

type PresenceState = {
  outputMutedSince?: number;
  micMutedSince?: number;
};

export class Ts3BotService {
  private ts?: TeamSpeak;
  private readonly options: Options;
  private readonly logger: Logger;
  private readonly renderer: ChannelRenderer;
  private readonly deathPokeLimiter: MasspokeLimiter;
  private readonly statusGroupSync: StatusGroupSync;

  private reconnectTimer?: NodeJS.Timeout;
  private presenceTimer?: NodeJS.Timeout;
  private renderTimer?: NodeJS.Timeout;
  private statusSyncTimer?: NodeJS.Timeout;
  private destroyed = false;
  private readonly presenceMap = new Map<string, PresenceState>();

  constructor(options: Options) {
    this.options = options;
    this.logger = options.logger;

    this.renderer = new ChannelRenderer({
      logger: this.logger,
      maxDescriptionLength: options.maxChannelDescriptionLength ?? 7000,
    });

    this.deathPokeLimiter = new MasspokeLimiter(
      options.deathPokeBurstSize ?? 5,
      options.deathPokeCooldownSec ?? 30
    );

    this.statusGroupSync = new StatusGroupSync({
      logger: this.logger,
      onlineServerGroupId: options.onlineServerGroupId,
      offlineServerGroupId: options.offlineServerGroupId,
      noDescriptionServerGroupId: options.noDescriptionServerGroupId,
      removeOldStatusGroups: options.removeOldStatusGroups,
      descriptionRegex: options.descriptionRegex ?? undefined,
    });
  }

  async connect() {
    this.logger.info(
      {
        host: this.options.host,
        queryPort: this.options.queryPort,
        serverPort: this.options.serverPort,
        virtualServerId: this.options.virtualServerId,
      },
      "Conectando ao TeamSpeak..."
    );

    const connectionOptions: any = {
      host: this.options.host,
      queryport: this.options.queryPort,
      username: this.options.username,
      password: this.options.password,
      nickname: this.options.nickname,
    };

    if (this.options.serverPort) {
      connectionOptions.serverport = this.options.serverPort;
    }

    this.ts = await TeamSpeak.connect(connectionOptions);

    if (!this.options.serverPort && this.options.virtualServerId) {
      const anyTs = this.ts as any;

      if (typeof anyTs.useBySid === "function") {
        await anyTs.useBySid(this.options.virtualServerId);
      } else if (typeof anyTs.use === "function") {
        await anyTs.use(this.options.virtualServerId);
      }
    }

    this.registerConnectionGuards();
    this.logger.info("Conectado ao TeamSpeak.");
  }

  async bootstrap() {
    if (!this.ts) return;

    this.logger.info("Registrando handlers do TS3...");

    this.ts.on("clientconnect", async (event: any) => {
      try {
        const client = event?.client;
        if (!client) return;
        if ((client as any).type === 1) return;

        if (this.options.welcomeMessageEnabled !== false) {
          const canReceiveWelcome = await this.hasPermission(
            client,
            this.options.welcomeAllowedServerGroups
          );

          if (canReceiveWelcome) {
            const welcome =
              this.options.welcomeMessage?.trim() ||
              "👋 Bem-vindo ao TS.\nDigite !help para ver comandos disponíveis.";

            await client.message(welcome);
          }
        }

        if (this.options.descriptionParserEnabled) {
          setTimeout(() => {
            void this.syncSingleClientStatus(client);
          }, 3000);
        }
      } catch (error: any) {
        this.logger.error(
          { errorMessage: error?.message, errorStack: error?.stack },
          "Erro no evento clientconnect"
        );
      }
    });

    this.ts.on("clientmoved", async (event: any) => {
      try {
        const client = event?.client;
        if (!client) return;
        if ((client as any).type === 1) return;

        if (this.options.descriptionParserEnabled) {
          await this.syncSingleClientStatus(client);
        }
      } catch {
        // ignora
      }
    });

    this.ts.on("textmessage", async (event: any) => {
      try {
        if (!event.invoker) return;

        const msg = String(event.msg ?? "").trim();
        if (!msg.startsWith("!")) return;

        const client = event.invoker;

        const canUseBotChat = await this.hasPermission(
          client,
          this.options.botChatAllowedServerGroups
        );

        if (!canUseBotChat) {
          return;
        }

        const args = msg.split(" ");
        const command = args.shift()?.toLowerCase();

        switch (command) {
          case "!help":
            await client.message(`📜 Comandos disponíveis:

!help
!afk
!masspoke <mensagem>`);
            break;

          case "!afk":
            if (!(await this.hasPermission(client, this.options.allowedAfkServerGroups))) {
              await client.message("Você não tem permissão para usar !afk.");
              return;
            }
            await this.moveToAfk(client, "manual_command");
            break;

          case "!masspoke":
            if (!(await this.hasPermission(client, this.options.allowedMasspokeServerGroups))) {
              await client.message("Você não tem permissão para usar !masspoke.");
              return;
            }
            await this.masspoke(client, args.join(" "));
            break;

          default:
            await client.message("Comando não reconhecido. Digite !help.");
            break;
        }
      } catch (error: any) {
        this.logger.error(
          { errorMessage: error?.message, errorStack: error?.stack },
          "Erro no evento textmessage"
        );
      }
    });

    this.startPresenceMonitor();
    this.startChannelRenderer();
    this.startStatusGroupSync();
    this.logger.info("Bot TS3 pronto.");
  }

  private registerConnectionGuards() {
    if (!this.ts) return;

    const onLost = async (reason: string) => {
      if (this.destroyed) return;

      this.logger.warn({ reason }, "Conexao TS3 perdida. Agendando reconnect...");
      this.scheduleReconnect();
    };

    this.ts.on("close", () => {
      void onLost("close");
    });

    this.ts.on("error", (error: any) => {
      this.logger.error(
        {
          errorMessage: error?.message,
          errorStack: error?.stack,
          errorId: error?.id,
          errorMsg: error?.msg,
        },
        "Erro de conexao TS3"
      );
    });
  }

  private scheduleReconnect() {
    if (this.reconnectTimer || this.destroyed) return;

    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = undefined;

      try {
        this.logger.info("Tentando reconnect TS3...");
        await this.connect();
        await this.bootstrap();
        this.logger.info("Reconnect TS3 concluido.");
      } catch (error: any) {
        this.logger.error(
          { errorMessage: error?.message, errorStack: error?.stack },
          "Falha no reconnect TS3"
        );
        this.scheduleReconnect();
      }
    }, 5000);
  }

  private startPresenceMonitor() {
    if (this.presenceTimer) {
      clearInterval(this.presenceTimer);
    }

    this.presenceTimer = setInterval(async () => {
      try {
        await this.checkPresenceRules();
      } catch (error: any) {
        this.logger.error(
          { errorMessage: error?.message, errorStack: error?.stack },
          "Erro no presence monitor"
        );
      }
    }, 15000);
  }

  private startStatusGroupSync() {
    if (this.statusSyncTimer) {
      clearInterval(this.statusSyncTimer);
    }

    if (!this.options.descriptionParserEnabled) {
      return;
    }

    this.statusSyncTimer = setInterval(async () => {
      try {
        await this.syncStatusGroupsFromDescriptions();
      } catch (error: any) {
        this.logger.error(
          { errorMessage: error?.message, errorStack: error?.stack },
          "Erro no status group sync"
        );
      }
    }, 20000);
  }

  private async syncSingleClientStatus(client: any) {
    if (!this.ts) return;
    if (!this.options.getSnapshot) return;
    if (!this.options.descriptionParserEnabled) return;

    const snapshot = await this.options.getSnapshot();
    const knownCharacters = this.buildKnownCharactersMap(snapshot);

    try {
      const info = await client.getInfo();

      const description = String(
        (info as any)?.clientDescription ??
          (info as any)?.client_description ??
          (client as any)?.clientDescription ??
          (client as any)?.client_description ??
          (client as any)?.description ??
          ""
      ).trim();

      if (!description) {
        await this.statusGroupSync.syncClientGroups(client, "no_description");
        return;
      }

      const extractedName = this.statusGroupSync.resolveCharacterName(description);

      if (!extractedName) {
        await this.statusGroupSync.syncClientGroups(client, "no_description");
        return;
      }

      const status = knownCharacters.get(extractedName.toLowerCase()) ?? "offline";
      await this.statusGroupSync.syncClientGroups(client, status);
    } catch (err) {
      this.logger?.warn(
        { err, nickname: (client as any)?.nickname },
        "Falha ao sincronizar status do client"
      );
    }
  }

  private buildKnownCharactersMap(snapshot: {
    friendCharacters: SnapshotCharacter[];
    huntedCharacters: SnapshotCharacter[];
    friendGuilds: SnapshotGuild[];
    huntedGuilds: SnapshotGuild[];
  }) {
    const knownCharacters = new Map<string, "online" | "offline">();

    for (const char of snapshot.friendCharacters) {
      if (!char.name) continue;
      knownCharacters.set(char.name.toLowerCase(), char.status ?? "offline");
    }

    for (const char of snapshot.huntedCharacters) {
      if (!char.name) continue;
      if (!knownCharacters.has(char.name.toLowerCase())) {
        knownCharacters.set(char.name.toLowerCase(), char.status ?? "offline");
      }
    }

    for (const guild of snapshot.friendGuilds) {
      for (const member of guild.members) {
        if (!member.name) continue;
        if (!knownCharacters.has(member.name.toLowerCase())) {
          knownCharacters.set(member.name.toLowerCase(), member.status ?? "offline");
        }
      }
    }

    for (const guild of snapshot.huntedGuilds) {
      for (const member of guild.members) {
        if (!member.name) continue;
        if (!knownCharacters.has(member.name.toLowerCase())) {
          knownCharacters.set(member.name.toLowerCase(), member.status ?? "offline");
        }
      }
    }

    return knownCharacters;
  }

  private async syncStatusGroupsFromDescriptions() {
    if (!this.ts) return;
    if (!this.options.getSnapshot) return;

    const snapshot = await this.options.getSnapshot();
    const knownCharacters = this.buildKnownCharactersMap(snapshot);

    const clients = await this.ts.clientList();

    for (const client of clients) {
      try {
        if ((client as any).type === 1) continue;

        const info = await client.getInfo();

        const description = String(
          (info as any)?.clientDescription ??
            (info as any)?.client_description ??
            (client as any)?.clientDescription ??
            (client as any)?.client_description ??
            (client as any)?.description ??
            ""
        ).trim();

        this.logger.info(
          {
            nickname: (client as any)?.nickname,
            description,
          },
          "Descricao lida do client"
        );

        if (!description) {
          await this.statusGroupSync.syncClientGroups(client, "no_description");
          continue;
        }

        const extractedName = this.statusGroupSync.resolveCharacterName(description);

        this.logger.info(
          {
            nickname: (client as any)?.nickname,
            description,
            extractedName,
          },
          "Parser de descricao executado"
        );

        if (!extractedName) {
          await this.statusGroupSync.syncClientGroups(client, "no_description");
          continue;
        }

        const status = knownCharacters.get(extractedName.toLowerCase()) ?? "offline";

        this.logger.info(
          {
            nickname: (client as any)?.nickname,
            extractedName,
            resolvedStatus: status,
          },
          "Status resolvido por descricao"
        );

        await this.statusGroupSync.syncClientGroups(client, status);
      } catch (err) {
        this.logger?.warn(
          { err, nickname: (client as any)?.nickname },
          "Falha ao processar status por descrição"
        );
      }
    }
  }

  private startChannelRenderer() {
    if (this.renderTimer) {
      clearInterval(this.renderTimer);
    }

    if (!this.options.renderChannelsEnabled) {
      return;
    }

    const run = async () => {
      try {
        await this.renderChannels();
      } catch (error: any) {
        this.logger.error(
          { errorMessage: error?.message, errorStack: error?.stack },
          "Erro no channel renderer"
        );
      }
    };

    void run();

    const interval = (this.options.renderIntervalSec ?? 60) * 1000;

    this.renderTimer = setInterval(() => {
      void run();
    }, interval);
  }

  private async renderChannels() {
    if (!this.ts) return;

    const snapshot = this.options.getSnapshot
      ? await this.options.getSnapshot()
      : {
          friendCharacters: [],
          huntedCharacters: [],
          friendGuilds: [],
          huntedGuilds: [],
          recentDeaths: [],
          presenceMap: new Map(),
        };

    const presenceMap = snapshot.presenceMap ?? new Map();

    const sortByLevelDesc = (a: any, b: any) =>
      (Number(b.level) || 0) - (Number(a.level) || 0);

    const groupByVocation = (chars: any[]) => {
      const groups: Record<string, any[]> = {};

      for (const char of chars) {
        const key = this.vocationGroup(char.vocation);
        if (!groups[key]) groups[key] = [];
        groups[key].push(char);
      }

      for (const key of Object.keys(groups)) {
        groups[key].sort(sortByLevelDesc);
      }

      return groups;
    };

    const friendChars = [...snapshot.friendCharacters].sort(sortByLevelDesc);
    const huntedChars = [...snapshot.huntedCharacters].sort(sortByLevelDesc);

    const onlineFriends = friendChars.filter((c) => c.status === "online");
    const onlineHunteds = huntedChars.filter((c) => c.status === "online");

    const onlineFriendGuildMembers = snapshot.friendGuilds
      .flatMap((g) =>
        g.members
          .filter((m) => m.status === "online")
          .map((m) => ({
            ...m,
            guildName: g.name,
          }))
      )
      .sort(sortByLevelDesc);

    const onlineHuntedGuildMembers = snapshot.huntedGuilds
      .flatMap((g) =>
        g.members
          .filter((m) => m.status === "online")
          .map((m) => ({
            ...m,
            guildName: g.name,
          }))
      )
      .sort(sortByLevelDesc);

    const groupedFriendPlayers = groupByVocation(friendChars);
    const groupedHuntedPlayers = groupByVocation(huntedChars);
    const groupedFriendGuildMembers = groupByVocation(onlineFriendGuildMembers);
    const groupedHuntedGuildMembers = groupByVocation(onlineHuntedGuildMembers);

    const renderGrouped = (groups: Record<string, any[]>, includeGuild = false) => {
      const order = [
        "Exalted Monks",
        "Elder Druids",
        "Master Sorcerers",
        "Royal Paladins",
        "Elite Knights",
        "Others",
      ];
      const lines: string[] = [];

      for (const title of order) {
        const items = groups[title] ?? [];
        if (!items.length) continue;

        lines.push(this.bbSection(title));

        for (const item of items) {
          const statusDot =
            item.status === "online"
              ? this.bbColor("●", "#008000")
              : this.bbColor("●", "#666666");

          const levelColor =
            Number(item.level) >= 1000
              ? "#008000"
              : Number(item.level) >= 500
                ? "#2e8b57"
                : "#333333";

          const guildSuffix =
            includeGuild && this.options.showGuildNameInLists
              ? ` ${this.bbMuted(`(${item.guildName})`)}`
              : "";

          const presence = presenceMap.get(String(item.name ?? "").toLowerCase());
          const onlineDuration =
            item.status === "online" && presence?.firstSeenAt
              ? this.formatDuration(Date.now() - new Date(presence.firstSeenAt).getTime())
              : null;

          lines.push(
            `${statusDot} ${this.bbColor(String(item.level ?? "?"), levelColor)} ${this.bbWhite(item.name)}${
              onlineDuration ? ` ${this.bbMuted(`[${onlineDuration}]`)}` : ""
            }${guildSuffix}`
          );
        }

        lines.push("");
      }

      return lines;
    };

    const updatedAt = this.options.showUpdatedAtInDescriptions
      ? this.bbMuted(`Atualizado em ${new Date().toLocaleString("pt-BR")}`)
      : "";

    const friendLines = [
      this.bbTitle("Friend List"),
      ...(updatedAt ? [updatedAt] : []),
      "",
      this.bbMuted(
        `Players: ${friendChars.length} | Online: ${onlineFriends.length} | Guilds: ${snapshot.friendGuilds.length} | Guild members online: ${onlineFriendGuildMembers.length}`
      ),
      "",
      ...renderGrouped(groupedFriendPlayers, false),
      ...renderGrouped(groupedFriendGuildMembers, true),
    ];

    const huntedLines = [
      this.bbTitle("Hunted List"),
      ...(updatedAt ? [updatedAt] : []),
      "",
      this.bbMuted(
        `Players: ${huntedChars.length} | Online: ${onlineHunteds.length} | Guilds: ${snapshot.huntedGuilds.length} | Guild members online: ${onlineHuntedGuildMembers.length}`
      ),
      "",
      ...renderGrouped(groupedHuntedPlayers, false),
      ...renderGrouped(groupedHuntedGuildMembers, true),
    ];

    const friendStatsLines = [
      this.bbTitle("Friend Stats"),
      ...(updatedAt ? [updatedAt] : []),
      "",
      this.bbInfoLine("Players monitorados", String(friendChars.length)),
      this.bbInfoLine("Players online", String(onlineFriends.length)),
      this.bbInfoLine("Guilds monitoradas", String(snapshot.friendGuilds.length)),
      this.bbInfoLine("Membros online em guilds", String(onlineFriendGuildMembers.length)),
    ];

    const huntedStatsLines = [
      this.bbTitle("Hunted Stats"),
      ...(updatedAt ? [updatedAt] : []),
      "",
      this.bbInfoLine("Players monitorados", String(huntedChars.length)),
      this.bbInfoLine("Players online", String(onlineHunteds.length)),
      this.bbInfoLine("Guilds monitoradas", String(snapshot.huntedGuilds.length)),
      this.bbInfoLine("Membros online em guilds", String(onlineHuntedGuildMembers.length)),
    ];

    const deathHistoryLines = [
      this.bbTitle("Death History"),
      ...(updatedAt ? [updatedAt] : []),
      "",
      ...snapshot.recentDeaths.map(
        (d) =>
          `${this.bbMuted(`[${d.category}]`)} ${this.bbWhite(d.characterName)} - ${this.bbColor(
            `lvl ${d.level ?? "?"}`,
            "#ff8c00"
          )} - ${this.bbMuted(d.killedBy ?? "desconhecido")}`
      ),
    ];

    const claimedRespawnsLines = [
      this.bbTitle("Claimed Respawns"),
      ...(updatedAt ? [updatedAt] : []),
      "",
      this.bbMuted("Em breve: render real de respawns claimed pelo painel."),
    ];

    await this.renderer.renderMultiChannelBlock(
      this,
      this.parseIds(this.options.friendListChannelIds),
      "📘 Friend List",
      friendLines
    );

    await this.renderer.renderMultiChannelBlock(
      this,
      this.parseIds(this.options.huntedListChannelIds),
      "📕 Hunted List",
      huntedLines
    );

    await this.renderer.renderSingleChannelBlock(
      this,
      this.options.friendStatsChannelId,
      "📗 Friend Stats",
      friendStatsLines
    );

    await this.renderer.renderSingleChannelBlock(
      this,
      this.options.huntedStatsChannelId,
      "📙 Hunted Stats",
      huntedStatsLines
    );

    await this.renderer.renderSingleChannelBlock(
      this,
      this.options.deathHistoryChannelId,
      "☠️ Death History",
      deathHistoryLines
    );

    await this.renderer.renderSingleChannelBlock(
      this,
      this.options.claimedRespawnsChannelId,
      "⏰ Claimed Respawns",
      claimedRespawnsLines
    );
  }

  private bbTitle(text: string) {
    if (!this.options.useBbcodeColors) return text;
    return `[center][b][color=#2f5fd0]${text}[/color][/b][/center]`;
  }

  private bbSection(text: string) {
    if (!this.options.useBbcodeColors) return text;
    return `[b][color=#2d3fb7]${text}[/color][/b]`;
  }

  private bbMuted(text: string) {
    if (!this.options.useBbcodeColors) return text;
    return `[color=#222222]${text}[/color]`;
  }

  private bbWhite(text: string) {
    if (!this.options.useBbcodeColors) return text;
    return `[color=#111111]${text}[/color]`;
  }

  private bbColor(text: string, color: string) {
    if (!this.options.useBbcodeColors) return text;
    return `[color=${color}]${text}[/color]`;
  }

  private bbInfoLine(label: string, value: string) {
    return `${this.bbMuted(`${label}:`)} ${this.bbWhite(value)}`;
  }

  private vocationGroup(vocation?: string) {
    const v = String(vocation ?? "").toLowerCase();

    if (v.includes("monk")) return "Exalted Monks";
    if (v.includes("druid")) return "Elder Druids";
    if (v.includes("sorcerer")) return "Master Sorcerers";
    if (v.includes("paladin")) return "Royal Paladins";
    if (v.includes("knight")) return "Elite Knights";
    return "Others";
  }

  private parseIds(raw?: string) {
    if (!raw?.trim()) return [];
    return raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  private formatDuration(ms: number) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600)
      .toString()
      .padStart(2, "0");
    const minutes = Math.floor((totalSeconds % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const seconds = Math.floor(totalSeconds % 60)
      .toString()
      .padStart(2, "0");

    return `${hours}:${minutes}:${seconds}`;
  }

  private async checkPresenceRules() {
    if (!this.ts) return;
    if (!this.options.afkChannelId) return;

    const clients = await this.ts.clientList();

    for (const client of clients) {
      try {
        if ((client as any).type === 1) continue;

        const clid = String((client as any).clid ?? (client as any).id ?? "");
        if (!clid) continue;

        const currentChannelId = String((client as any).cid ?? "");
        if (currentChannelId && currentChannelId === this.options.afkChannelId) {
          this.presenceMap.delete(clid);
          continue;
        }

        const state = this.presenceMap.get(clid) ?? {};
        const outputMuted = this.isOutputMuted(client);
        const micMuted = this.isMicMuted(client);
        const idleMs = this.getIdleMs(client);
        const now = Date.now();

        if (outputMuted) {
          if (!state.outputMutedSince) state.outputMutedSince = now;
        } else {
          state.outputMutedSince = undefined;
        }

        if (micMuted) {
          if (!state.micMutedSince) state.micMutedSince = now;
        } else {
          state.micMutedSince = undefined;
        }

        this.presenceMap.set(clid, state);

        if (this.options.autoMoveAfkOnOutputMute && state.outputMutedSince) {
          const delayMs = (this.options.autoMoveAfkOnOutputMuteDelaySec ?? 0) * 1000;
          if (now - state.outputMutedSince >= delayMs) {
            await this.moveToAfk(client, "output_muted");
            this.presenceMap.delete(clid);
            continue;
          }
        }

        if (this.options.autoMoveAfkOnMicMute && state.micMutedSince) {
          const delayMs = (this.options.autoMoveAfkOnMicMuteDelayMin ?? 30) * 60 * 1000;
          if (now - state.micMutedSince >= delayMs) {
            await this.moveToAfk(client, "mic_muted_timeout");
            this.presenceMap.delete(clid);
            continue;
          }
        }

        if (this.options.autoMoveAfkOnIdle) {
          const delayMs = (this.options.autoMoveAfkOnIdleDelayMin ?? 30) * 60 * 1000;
          if (idleMs >= delayMs) {
            await this.moveToAfk(client, "idle_timeout");
            this.presenceMap.delete(clid);
            continue;
          }
        }
      } catch (error: any) {
        this.logger.warn(
          { client: (client as any)?.nickname, errorMessage: error?.message },
          "Falha ao avaliar regras de presence para cliente"
        );
      }
    }
  }

  private isOutputMuted(client: any) {
    return (
      String(client?.outputmuted ?? "0") === "1" ||
      String(client?.outputhardware ?? "1") === "0" ||
      String(client?.client_output_muted ?? "0") === "1" ||
      String(client?.client_output_hardware ?? "1") === "0" ||
      String(client?.client_away ?? "0") === "1"
    );
  }

  private isMicMuted(client: any) {
    return (
      String(client?.inputmuted ?? "0") === "1" ||
      String(client?.inputhardware ?? "1") === "0" ||
      String(client?.client_input_muted ?? "0") === "1" ||
      String(client?.client_input_hardware ?? "1") === "0"
    );
  }

  private getIdleMs(client: any) {
    const idleRaw = client?.idleTime ?? client?.client_idle_time ?? client?.idle ?? 0;
    const idleNum = Number(idleRaw) || 0;
    if (idleNum > 100000) return idleNum;
    return idleNum * 1000;
  }

  private async hasPermission(client: any, allowedGroupsRaw?: string) {
    if (!allowedGroupsRaw?.trim()) return true;

    try {
      const allowed = allowedGroupsRaw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      let clientGroups = String((client as any).servergroups ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      if (!clientGroups.length && typeof client.getInfo === "function") {
        const info = await client.getInfo();
        clientGroups = String((info as any)?.servergroups ?? "")
          .split(",")
          .map((item: string) => item.trim())
          .filter(Boolean);
      }

      return allowed.some((groupId) => clientGroups.includes(groupId));
    } catch {
      return false;
    }
  }

  async moveToAfk(client: any, reason: string) {
    if (!this.ts) return;

    try {
      const afkChannelId = this.options.afkChannelId;
      if (!afkChannelId) {
        await client.message("Canal AFK não configurado nesta instância.");
        return;
      }

      await client.move(afkChannelId);

      this.logger.info(
        { client: client.nickname, reason, afkChannelId },
        "Cliente movido para AFK"
      );

      if (reason === "manual_command") {
        await client.message("Você foi movido para AFK.");
      }
    } catch (error: any) {
      this.logger.error(
        { errorMessage: error?.message, errorStack: error?.stack },
        "Erro ao mover para AFK"
      );
    }
  }

  async masspoke(sender: any, message: string) {
    if (!this.ts) return;

    try {
      if (!message?.trim()) {
        await sender.message("Use: !masspoke mensagem");
        return;
      }

      const clients = await this.ts.clientList();

      for (const client of clients) {
        if ((client as any).type === 1) continue;

        try {
          await client.poke(`[MassPoke] ${sender.nickname}: ${message}`);
        } catch {
          // ignora
        }
      }

      await sender.message("Masspoke enviado.");
    } catch (error: any) {
      this.logger.error(
        { errorMessage: error?.message, errorStack: error?.stack },
        "Erro no masspoke"
      );
    }
  }

  async enqueueDeathPokes(messages: string[]) {
    if (!this.ts) return;

    for (const message of messages) {
      this.deathPokeLimiter.enqueue(message);
    }

    await this.deathPokeLimiter.drain(async (message) => {
      const clients = await this.ts!.clientList();

      for (const client of clients) {
        if ((client as any).type === 1) continue;

        try {
          await client.poke(message);
        } catch {
          // ignora
        }
      }
    });
  }

  async broadcastRuntimeAlerts(
    alerts: Array<{ message: string; poke: boolean; privateMessage: boolean }>
  ) {
    if (!this.ts || !alerts.length) return;

    const clients = await this.ts.clientList();
    const userClients = clients.filter((client: any) => client.type !== 1);

    for (const alert of alerts) {
      if (alert.poke) {
        this.deathPokeLimiter.enqueue(alert.message);
      }

      if (alert.privateMessage) {
        for (const client of userClients) {
          try {
            await client.message(alert.message);
          } catch {
            // ignora
          }
        }
      }
    }

    await this.deathPokeLimiter.drain(async (message) => {
      const refreshedClients = await this.ts!.clientList();

      for (const client of refreshedClients) {
        if ((client as any).type === 1) continue;

        try {
          await client.poke(message);
        } catch {
          // ignora
        }
      }
    });
  }

  async updateChannelName(channelId: string, name: string) {
    if (!this.ts) return;

    const channel = await this.ts.getChannelById(String(channelId));
    if (!channel) {
      this.logger.warn({ channelId }, "Canal nao encontrado para atualizar nome");
      return;
    }

    await channel.edit({ channelName: name });
  }

  async updateChannelDescription(channelId: string, description: string) {
    if (!this.ts) return;

    const channel = await this.ts.getChannelById(String(channelId));
    if (!channel) {
      this.logger.warn({ channelId }, "Canal nao encontrado para atualizar descricao");
      return;
    }

    await channel.edit({ channelDescription: description });
  }

  async disconnect() {
    this.destroyed = true;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }

    if (this.presenceTimer) {
      clearInterval(this.presenceTimer);
      this.presenceTimer = undefined;
    }

    if (this.renderTimer) {
      clearInterval(this.renderTimer);
      this.renderTimer = undefined;
    }

    if (this.statusSyncTimer) {
      clearInterval(this.statusSyncTimer);
      this.statusSyncTimer = undefined;
    }

    try {
      await this.ts?.quit();
    } catch {
      // ignora
    }
  }
}