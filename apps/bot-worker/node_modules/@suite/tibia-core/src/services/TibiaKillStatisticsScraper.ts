import axios from "axios";
import * as cheerio from "cheerio";

export type WorldDeath = {
  characterName: string;
  level?: number;
  killedBy?: string;
  deathAt: Date;
  rawText: string;
};

export class TibiaKillStatisticsScraper {
  private readonly http = axios.create({
    timeout: 20000,
    headers: {
      "User-Agent": "Mozilla/5.0 TS3-Tibia-Suite/1.0",
    },
  });

  async getWorldDeaths(world: string): Promise<WorldDeath[]> {
    try {
      const url = `https://www.tibia.com/community/?subtopic=killstatistics&world=${encodeURIComponent(world)}`;
      const { data } = await this.http.get(url);

      const $ = cheerio.load(data);
      const deaths: WorldDeath[] = [];

      $("table.TableContent tr").each((_, row) => {
        const cols = $(row).find("td");
        if (cols.length < 2) return;

        const dateText = $(cols[0]).text().replace(/\s+/g, " ").trim();
        const detailsText = $(cols[1]).text().replace(/\s+/g, " ").trim();

        if (!detailsText.toLowerCase().includes("level")) return;

        const parsedDate = this.parseTibiaDate(dateText);
        if (!parsedDate) return;

        const levelMatch = detailsText.match(/level\s+(\d+)/i);
        const killedByMatch = detailsText.match(/by\s+(.+)$/i);
        const nameMatch = detailsText.match(/^(.+?)\s+(?:died|was killed)/i);

        const characterName = nameMatch?.[1]?.trim();
        if (!characterName) return;

        deaths.push({
          characterName,
          level: levelMatch ? Number(levelMatch[1]) : undefined,
          killedBy: killedByMatch?.[1]?.trim(),
          deathAt: parsedDate,
          rawText: detailsText,
        });
      });

      return deaths.sort((a, b) => b.deathAt.getTime() - a.deathAt.getTime());
    } catch {
      return [];
    }
  }

  private parseTibiaDate(input: string): Date | null {
    const text = input.replace(/\s+/g, " ").trim();

    const m = text.match(
      /^([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4}),\s+(\d{2}):(\d{2}):(\d{2})/
    );
    if (!m) return null;

    const monthMap: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
    };

    const month = monthMap[m[1].toLowerCase()];
    if (month === undefined) return null;

    return new Date(Date.UTC(
      Number(m[3]), month, Number(m[2]),
      Number(m[4]), Number(m[5]), Number(m[6])
    ));
  }
}