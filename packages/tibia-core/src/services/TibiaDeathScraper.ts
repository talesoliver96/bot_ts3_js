import axios from "axios";
import * as cheerio from "cheerio";

export type ScrapedDeath = {
  characterName: string;
  deathAt: Date;
  level?: number;
  killedBy?: string;
  rawDate?: string;
};

type CacheEntry = {
  expiresAt: number;
  value: ScrapedDeath[];
};

export class TibiaDeathScraper {
  private http = axios.create({
    timeout: 5000,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36",
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9,pt-BR;q=0.8,pt;q=0.7",
      Referer: "https://www.tibia.com/community/",
    },
    validateStatus: (status) => status >= 200 && status < 400,
  });

  private readonly cache = new Map<string, CacheEntry>();
  private readonly blockedUntil = new Map<string, number>();

  async getRecentDeaths(characterName: string): Promise<ScrapedDeath[]> {
  const key = characterName.toLowerCase();
  const now = Date.now();

  const blocked = this.blockedUntil.get(key);
  if (blocked && blocked > now) {
    return this.cache.get(key)?.value ?? [];
  }

  const cached = this.cache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  try {
    const url = "https://www.tibia.com/community/";
    const { data } = await this.http.get(url, {
      params: {
        name: characterName,
        _ts: Date.now(),
      },
    });

    const $ = cheerio.load(data);
    const deaths: ScrapedDeath[] = [];

    const container = $("div.TableContainer").filter((_, el) => {
      return $(el).text().toLowerCase().includes("character deaths");
    });

    if (!container.length) {
      this.setCache(key, []);
      return [];
    }

    const table = container.find("table.TableContent").first();

    table.find("tr").each((_, row) => {
      const cols = $(row).find("td");
      if (cols.length !== 2) return;

      const dateText = $(cols[0]).text().trim();
      const detailText = $(cols[1]).text().trim();

      if (!detailText.toLowerCase().includes("level")) return;

      const parsedDate = this.parseTibiaDate(dateText);
      if (!parsedDate) return;

      const levelMatch = detailText.match(/level\s+(\d+)/i);
      const killedByMatch = detailText.match(/by\s+(.+)$/i);

      deaths.push({
        characterName,
        deathAt: parsedDate,
        level: levelMatch ? Number(levelMatch[1]) : undefined,
        killedBy: killedByMatch
          ? killedByMatch[1].replace(/\.$/, "").trim()
          : undefined,
        rawDate: dateText,
      });
    });

    const sorted = deaths.sort((a, b) => b.deathAt.getTime() - a.deathAt.getTime());
    this.setCache(key, sorted);
    return sorted;
  } catch (err: any) {
    const status = err?.response?.status;

    if (status === 403) {
      this.blockedUntil.set(key, Date.now() + 60_000);
    } else {
      this.blockedUntil.set(key, Date.now() + 15_000);
      console.error("[DeathScraper] erro:", err?.message);
    }

    return this.cache.get(key)?.value ?? [];
  }
}

  // async getRecentDeaths(characterName: string): Promise<ScrapedDeath[]> {
  //   const key = characterName.toLowerCase();
  //   const now = Date.now();

  //   const blocked = this.blockedUntil.get(key);
  //   if (blocked && blocked > now) {
  //     return this.cache.get(key)?.value ?? [];
  //   }

  //   const cached = this.cache.get(key);
  //   if (cached && cached.expiresAt > now) {
  //     return cached.value;
  //   }

  //   try {
  //     const url = "https://www.tibia.com/community/";
  //     const { data } = await this.http.get(url, {
  //       params: {
  //         name: characterName,
  //         _ts: Date.now(),
  //       },
  //     });

  //     const $ = cheerio.load(data);
  //     const deaths: ScrapedDeath[] = [];

  //     const container = $("div.TableContainer").filter((_, el) => {
  //       return $(el).text().toLowerCase().includes("character deaths");
  //     });

  //     if (!container.length) {
  //       console.warn("[DeathScraper] tabela de deaths não encontrada");
  //       this.setCache(key, []);
  //       return [];
  //     }

  //     const table = container.find("table.TableContent").first();

  //     table.find("tr").each((_, row) => {
  //       const cols = $(row).find("td");
  //       if (cols.length !== 2) return;

  //       const dateText = $(cols[0]).text().trim();
  //       const detailText = $(cols[1]).text().trim();

  //       if (!detailText.toLowerCase().includes("level")) return;

  //       const parsedDate = this.parseTibiaDate(dateText);
  //       if (!parsedDate) return;

  //       const levelMatch = detailText.match(/level\s+(\d+)/i);
  //       const killedByMatch = detailText.match(/by\s+(.+)$/i);

  //       deaths.push({
  //         characterName,
  //         deathAt: parsedDate,
  //         level: levelMatch ? Number(levelMatch[1]) : undefined,
  //         killedBy: killedByMatch
  //           ? killedByMatch[1].replace(/\.$/, "").trim()
  //           : undefined,
  //         rawDate: dateText,
  //       });
  //     });

  //     console.log(
  //       `[DeathScraper] ${characterName} deaths encontradas:`,
  //       deaths.map((d) => ({
  //         rawDate: d.rawDate,
  //         deathAt: d.deathAt.toISOString(),
  //         level: d.level,
  //         killedBy: d.killedBy,
  //       }))
  //     );

  //     const sorted = deaths.sort((a, b) => b.deathAt.getTime() - a.deathAt.getTime());
  //     this.setCache(key, sorted);
  //     return sorted;
  //   } catch (err: any) {
  //     const status = err?.response?.status;
  //     console.error("[DeathScraper] erro:", err?.message);

  //     if (status === 403) {
  //       // backoff por personagem para não ficar martelando
  //       this.blockedUntil.set(key, Date.now() + 60_000);
  //     } else {
  //       this.blockedUntil.set(key, Date.now() + 15_000);
  //     }

  //     return this.cache.get(key)?.value ?? [];
  //   }
  // }

  private setCache(key: string, value: ScrapedDeath[]) {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + 10_000,
    });
  }

  private parseTibiaDate(text: string): Date | null {
    const m = text.match(
      /^([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4}),\s+(\d{2}):(\d{2}):(\d{2})/
    );

    if (!m) return null;

    const months: Record<string, number> = {
      jan: 0,
      feb: 1,
      mar: 2,
      apr: 3,
      may: 4,
      jun: 5,
      jul: 6,
      aug: 7,
      sep: 8,
      oct: 9,
      nov: 10,
      dec: 11,
    };

    const month = months[m[1].toLowerCase()];
    if (month === undefined) return null;

    return new Date(
      Date.UTC(
        Number(m[3]),
        month,
        Number(m[2]),
        Number(m[4]),
        Number(m[5]),
        Number(m[6])
      )
    );
  }
}