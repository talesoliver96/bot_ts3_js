export type TibiaCharacter = {
  name: string;
  world?: string;
  vocation?: string;
  level?: number;
  guildName?: string;
  status?: "online" | "offline";
};

export type TibiaGuildMember = {
  name: string;
  level?: number;
  vocation?: string;
  status?: "online" | "offline";
};

export type TibiaGuild = {
  name: string;
  world?: string;
  onlineCount: number;
  members: TibiaGuildMember[];
};