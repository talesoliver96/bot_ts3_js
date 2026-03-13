import type { Logger } from "pino";
import { DescriptionParser } from "./DescriptionParser.js";

type CharacterStatus = "online" | "offline" | "no_description";

type SyncOptions = {
  logger?: Logger;
  onlineServerGroupId?: string;
  offlineServerGroupId?: string;
  noDescriptionServerGroupId?: string;
  removeOldStatusGroups?: boolean;
  descriptionRegex?: string;
};

export class StatusGroupSync {
  private readonly logger?: Logger;
  private readonly onlineServerGroupId?: string;
  private readonly offlineServerGroupId?: string;
  private readonly noDescriptionServerGroupId?: string;
  private readonly removeOldStatusGroups: boolean;
  private readonly descriptionRegex?: string;

  constructor(options: SyncOptions) {
    this.logger = options.logger;
    this.onlineServerGroupId = options.onlineServerGroupId;
    this.offlineServerGroupId = options.offlineServerGroupId;
    this.noDescriptionServerGroupId = options.noDescriptionServerGroupId;
    this.removeOldStatusGroups = options.removeOldStatusGroups ?? true;
    this.descriptionRegex = options.descriptionRegex ?? undefined;
  }

  resolveCharacterName(description?: string | null) {
    return DescriptionParser.extractCharacterName(description, this.descriptionRegex);
  }

  async syncClientGroups(client: any, status: CharacterStatus) {
    const targetGroupId =
      status === "online"
        ? this.onlineServerGroupId
        : status === "offline"
          ? this.offlineServerGroupId
          : this.noDescriptionServerGroupId;

    const managedGroupIds = [
      this.onlineServerGroupId,
      this.offlineServerGroupId,
      this.noDescriptionServerGroupId,
    ].filter(Boolean) as string[];

    if (!targetGroupId && !this.removeOldStatusGroups) return;

    try {
      const currentGroups = String(client?.servergroups ?? "")
        .split(",")
        .map((g: string) => g.trim())
        .filter(Boolean);

      if (this.removeOldStatusGroups) {
        for (const groupId of managedGroupIds) {
          if (currentGroups.includes(groupId) && groupId !== targetGroupId) {
            try {
              await client.delGroups([groupId]);
            } catch {
              // ignora
            }
          }
        }
      }

      if (targetGroupId && !currentGroups.includes(targetGroupId)) {
        try {
          await client.addGroups([targetGroupId]);
        } catch (err) {
          this.logger?.warn(
            { err, nickname: client?.nickname, targetGroupId },
            "Falha ao adicionar server group de status"
          );
        }
      }
    } catch (err) {
      this.logger?.warn(
        { err, nickname: client?.nickname },
        "Falha ao sincronizar groups de status"
      );
    }
  }
}