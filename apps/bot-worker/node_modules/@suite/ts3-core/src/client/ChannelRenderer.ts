import type { Logger } from "pino";

type RendererOptions = {
  logger?: Logger;
  maxDescriptionLength: number;
};

export class ChannelRenderer {
  private readonly logger?: Logger;
  private readonly maxDescriptionLength: number;

  constructor(options: RendererOptions) {
    this.logger = options.logger;
    this.maxDescriptionLength = options.maxDescriptionLength;
  }

  async renderSingleChannelBlock(
    service: any,
    channelId?: string,
    title?: string,
    lines: string[] = []
  ) {
    if (!channelId?.trim()) return;

    const description = this.buildDescription(lines);
    await service.updateChannelName(channelId, title ?? "Info");
    await service.updateChannelDescription(channelId, description);
  }

  async renderMultiChannelBlock(
    service: any,
    channelIds: string[],
    baseTitle: string,
    lines: string[] = []
  ) {
    if (!channelIds?.length) return;

    const blocks = this.splitLinesIntoBlocks(lines);

    for (let i = 0; i < channelIds.length; i++) {
      const channelId = channelIds[i];
      const block = blocks[i] ?? [];

      const title =
        channelIds.length > 1
          ? `${baseTitle} ${i + 1}`
          : baseTitle;

      const description = this.buildDescription(block);
      await service.updateChannelName(channelId, title);
      await service.updateChannelDescription(channelId, description);
    }
  }

  private splitLinesIntoBlocks(lines: string[]) {
    const blocks: string[][] = [];
    let current: string[] = [];
    let currentLen = 0;

    for (const line of lines) {
      const addition = (line?.length ?? 0) + 1;

      if (currentLen + addition > this.maxDescriptionLength && current.length > 0) {
        blocks.push(current);
        current = [];
        currentLen = 0;
      }

      current.push(line);
      currentLen += addition;
    }

    if (current.length > 0) {
      blocks.push(current);
    }

    return blocks;
  }

  private buildDescription(lines: string[]) {
    return lines.join("\n").trim();
  }
}