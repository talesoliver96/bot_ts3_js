import axios from "axios";
import type { TibiaCharacter, TibiaGuild } from "../types.js";

type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

export class TibiaDataService {
  private readonly api = axios.create({
    baseURL: "https://api.tibiadata.com/v4",
    timeout: 15000,
    headers: {
      "User-Agent": "TS3-Tibia-Suite/1.0",
    },
  });

  private static characterCache = new Map<string, CacheEntry<TibiaCharacter | null>>();
  private static worldCache = new Map<string, CacheEntry<any[]>>();
  private static guildCache = new Map<string, CacheEntry<TibiaGuild | null>>();

  async getCharacter(name: string): Promise<TibiaCharacter | null> {
    const key = name.toLowerCase();
    const cached = TibiaDataService.characterCache.get(key);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    try {
      const encoded = encodeURIComponent(name);
      const { data } = await this.api.get(`/character/${encoded}`);

      const c = data?.character?.character;
      const result: TibiaCharacter | null = c
        ? {
            name: c.name,
            world: c.world,
            vocation: c.vocation,
            level: c.level,
            guildName: c.guild?.name,
            status: "offline",
          }
        : null;

      TibiaDataService.characterCache.set(key, {
        value: result,
        expiresAt: Date.now() + 30_000,
      });

      return result;
    } catch {
      TibiaDataService.characterCache.set(key, {
        value: null,
        expiresAt: Date.now() + 10_000,
      });
      return null;
    }
  }

  async getWorldOnlineList(world: string) {
    const key = world.toLowerCase();
    const cached = TibiaDataService.worldCache.get(key);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    try {
      const encoded = encodeURIComponent(world);
      const { data } = await this.api.get(`/world/${encoded}`);

      const players =
        data?.world?.online_players ??
        data?.world?.players_online ??
        data?.world?.players ??
        [];

      const result = players
        .map((player: any) => ({
          name: player.name,
          level: Number(player.level) || 0,
          vocation: player.vocation ?? "",
          status: "online" as const,
        }))
        .filter((player: any) => player.name);

      TibiaDataService.worldCache.set(key, {
        value: result,
        expiresAt: Date.now() + 10_000,
      });

      return result;
    } catch {
      TibiaDataService.worldCache.set(key, {
        value: [],
        expiresAt: Date.now() + 5_000,
      });
      return [];
    }
  }

  async getGuild(name: string): Promise<TibiaGuild | null> {
    const key = name.toLowerCase();
    const cached = TibiaDataService.guildCache.get(key);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    try {
      const encoded = encodeURIComponent(name);
      const { data } = await this.api.get(`/guild/${encoded}`);

      const root = data?.guild ?? data;
      const guildData = root?.guild ?? root;

      const guildName = guildData?.name;
      const guildWorld = guildData?.world;

      if (!guildName) {
        TibiaDataService.guildCache.set(key, {
          value: null,
          expiresAt: Date.now() + 10_000,
        });
        return null;
      }

      const rawMembers =
        root?.members ??
        guildData?.members ??
        [];

      const flattenedMembers = this.flattenGuildMembers(rawMembers);

      const parsedMembers = flattenedMembers
        .map((member: any) => {
          const rawStatus = String(
            member?.status ??
              member?.online_status ??
              member?.current_status ??
              ""
          ).toLowerCase();

          return {
            name: member?.name,
            level: Number(member?.level) || 0,
            vocation: member?.vocation ?? "",
            status: rawStatus.includes("online") ? "online" : "offline",
          };
        })
        .filter((member: any) => member.name);

      const result: TibiaGuild = {
        name: guildName,
        world: guildWorld,
        onlineCount: parsedMembers.filter((m: any) => m.status === "online").length,
        members: parsedMembers,
      };

      TibiaDataService.guildCache.set(key, {
        value: result,
        expiresAt: Date.now() + 60_000,
      });

      console.log(
        `[TibiaDataService] Guild ${guildName} carregada (${parsedMembers.length} membros)`
      );

      return result;
    } catch {
      TibiaDataService.guildCache.set(key, {
        value: null,
        expiresAt: Date.now() + 10_000,
      });
      return null;
    }
  }

  private flattenGuildMembers(rawMembers: any[]): any[] {
    if (!Array.isArray(rawMembers)) return [];

    const result: any[] = [];

    for (const item of rawMembers) {
      if (!item) continue;

      if (Array.isArray(item)) {
        result.push(...this.flattenGuildMembers(item));
        continue;
      }

      if (item.name) {
        result.push(item);
        continue;
      }

      if (Array.isArray(item.members)) {
        result.push(...this.flattenGuildMembers(item.members));
        continue;
      }

      if (Array.isArray(item.characters)) {
        result.push(...this.flattenGuildMembers(item.characters));
        continue;
      }
    }

    return result;
  }
}