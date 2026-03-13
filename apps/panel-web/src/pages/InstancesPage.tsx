import { useEffect, useState } from "react";
import { api } from "../lib/api.js";

type ServerForm = {
  name: string;
  host: string;
  queryPort: number;
  serverPort?: number | null;
  nickname: string;
  username: string;
  password: string;
  virtualServerId: number;
  welcomeMessage?: string;
  afkChannelId?: string;
  allowedMasspokeServerGroups?: string;
  allowedAfkServerGroups?: string;

  descriptionParserEnabled: boolean;
  onlineServerGroupId: string;
  offlineServerGroupId: string;
  noDescriptionServerGroupId: string;
  removeOldStatusGroups: boolean;
  descriptionRegex: string;
  useBbcodeColors: boolean;
  showGuildNameInLists: boolean;
  showUpdatedAtInDescriptions: boolean;

  deathPokeEnabled: boolean;
  friendDeathPokeEnabled: boolean;
  huntedDeathPokeEnabled: boolean;
  deathPokeBurstSize: number;
  deathPokeCooldownSec: number;

  friendGuildDeathPokeEnabled: boolean;
  huntedGuildDeathPokeEnabled: boolean;

  autoMoveAfkOnOutputMute: boolean;
  autoMoveAfkOnOutputMuteDelaySec: number;

  autoMoveAfkOnMicMute: boolean;
  autoMoveAfkOnMicMuteDelayMin: number;

  autoMoveAfkOnIdle: boolean;
  autoMoveAfkOnIdleDelayMin: number;

  friendListChannelIds?: string;
  huntedListChannelIds?: string;
  friendStatsChannelId?: string;
  huntedStatsChannelId?: string;
  claimedRespawnsChannelId?: string;

  renderChannelsEnabled: boolean;
  renderIntervalSec: number;
  maxChannelDescriptionLength: number;

  deathHistoryChannelId?: string;

  huntedLoginAlertEnabled: boolean;
  huntedLoginAlertPoke: boolean;
  huntedLoginAlertMessage: boolean;
  huntedLoginAlertCooldownSec: number;

  guildMassLoginAlertEnabled: boolean;
  guildMassLoginAlertPoke: boolean;
  guildMassLoginAlertMessage: boolean;
  guildMassLoginThreshold: number;
  guildMassLoginWindowSec: number;
  guildMassLoginCooldownSec: number;

  welcomeMessageEnabled: boolean;
  welcomeAllowedServerGroups: string;
  botChatAllowedServerGroups: string;

  isEnabled: boolean;
};

const initialForm: ServerForm = {
  name: "",
  host: "127.0.0.1",
  queryPort: 10011,
  serverPort: 9987,
  nickname: "TSBot Pro",
  username: "serveradmin",
  password: "",
  virtualServerId: 1,
  welcomeMessage: "",
  afkChannelId: "",
  allowedMasspokeServerGroups: "",
  allowedAfkServerGroups: "",

  descriptionParserEnabled: false,
  onlineServerGroupId: "",
  offlineServerGroupId: "",
  noDescriptionServerGroupId: "",
  removeOldStatusGroups: true,
  descriptionRegex: "",
  useBbcodeColors: true,
  showGuildNameInLists: false,
  showUpdatedAtInDescriptions: true,

  deathPokeEnabled: false,
  friendDeathPokeEnabled: true,
  huntedDeathPokeEnabled: true,
  deathPokeBurstSize: 5,
  deathPokeCooldownSec: 30,

  autoMoveAfkOnOutputMute: false,
  autoMoveAfkOnOutputMuteDelaySec: 0,

  autoMoveAfkOnMicMute: false,
  autoMoveAfkOnMicMuteDelayMin: 30,

  autoMoveAfkOnIdle: false,
  autoMoveAfkOnIdleDelayMin: 30,

  friendListChannelIds: "",
  huntedListChannelIds: "",
  friendStatsChannelId: "",
  huntedStatsChannelId: "",
  claimedRespawnsChannelId: "",

  renderChannelsEnabled: false,
  renderIntervalSec: 60,
  maxChannelDescriptionLength: 7000,

  welcomeMessageEnabled: true,
  welcomeAllowedServerGroups: "",
  botChatAllowedServerGroups: "",

  friendGuildDeathPokeEnabled: true,
  huntedGuildDeathPokeEnabled: true,

  deathHistoryChannelId: "",

  huntedLoginAlertEnabled: false,
  huntedLoginAlertPoke: true,
  huntedLoginAlertMessage: false,
  huntedLoginAlertCooldownSec: 120,

  guildMassLoginAlertEnabled: false,
  guildMassLoginAlertPoke: true,
  guildMassLoginAlertMessage: false,
  guildMassLoginThreshold: 20,
  guildMassLoginWindowSec: 60,
  guildMassLoginCooldownSec: 300,

  isEnabled: true,
};

export function InstancesPage() {
  const [servers, setServers] = useState<any[]>([]);
  const [form, setForm] = useState<ServerForm>(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    const { data } = await api.get("/ts3-servers");
    setServers(data.servers ?? []);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingId) {
        await api.put(`/ts3-servers/${editingId}`, form);
      } else {
        await api.post("/ts3-servers", form);
      }

      setForm(initialForm);
      setEditingId(null);
      await load();
    } catch (error) {
      console.error(error);
      alert("Erro ao salvar instância.");
    } finally {
      setLoading(false);
    }
  }

  function editServer(server: any) {

    setEditingId(server.id);
    setForm({
      name: server.name ?? "",
      host: server.host ?? "",
      queryPort: server.queryPort ?? 10011,
      serverPort: server.serverPort ?? 9987,
      nickname: server.nickname ?? "",
      username: server.username ?? "",
      password: server.password ?? "",
      virtualServerId: server.virtualServerId ?? 1,
      welcomeMessage: server.welcomeMessage ?? "",
      afkChannelId: server.afkChannelId ?? "",
      allowedMasspokeServerGroups: server.allowedMasspokeServerGroups ?? "",
      allowedAfkServerGroups: server.allowedAfkServerGroups ?? "",

      autoMoveAfkOnOutputMute: !!server.autoMoveAfkOnOutputMute,
      autoMoveAfkOnOutputMuteDelaySec: server.autoMoveAfkOnOutputMuteDelaySec ?? 0,

      autoMoveAfkOnMicMute: !!server.autoMoveAfkOnMicMute,
      autoMoveAfkOnMicMuteDelayMin: server.autoMoveAfkOnMicMuteDelayMin ?? 30,

      autoMoveAfkOnIdle: !!server.autoMoveAfkOnIdle,
      autoMoveAfkOnIdleDelayMin: server.autoMoveAfkOnIdleDelayMin ?? 30,

      friendListChannelIds: server.friendListChannelIds ?? "",
      huntedListChannelIds: server.huntedListChannelIds ?? "",
      friendStatsChannelId: server.friendStatsChannelId ?? "",
      huntedStatsChannelId: server.huntedStatsChannelId ?? "",
      claimedRespawnsChannelId: server.claimedRespawnsChannelId ?? "",

      friendGuildDeathPokeEnabled: !!server.friendGuildDeathPokeEnabled,
      huntedGuildDeathPokeEnabled: !!server.huntedGuildDeathPokeEnabled,

      renderChannelsEnabled: !!server.renderChannelsEnabled,
      renderIntervalSec: server.renderIntervalSec ?? 60,
      maxChannelDescriptionLength: server.maxChannelDescriptionLength ?? 7000,

      deathHistoryChannelId: server.deathHistoryChannelId ?? "",

      isEnabled: !!server.isEnabled,

      welcomeMessageEnabled: !!server.welcomeMessageEnabled,
      welcomeAllowedServerGroups: server.welcomeAllowedServerGroups ?? "",
      botChatAllowedServerGroups: server.botChatAllowedServerGroups ?? "",

      deathPokeEnabled: !!server.deathPokeEnabled,
      friendDeathPokeEnabled: !!server.friendDeathPokeEnabled,
      huntedDeathPokeEnabled: !!server.huntedDeathPokeEnabled,
      deathPokeBurstSize: server.deathPokeBurstSize ?? 5,
      deathPokeCooldownSec: server.deathPokeCooldownSec ?? 30,

      descriptionParserEnabled: !!server.descriptionParserEnabled,
      onlineServerGroupId: server.onlineServerGroupId ?? "",
      offlineServerGroupId: server.offlineServerGroupId ?? "",
      noDescriptionServerGroupId: server.noDescriptionServerGroupId ?? "",
      removeOldStatusGroups: !!server.removeOldStatusGroups,
      descriptionRegex: server.descriptionRegex ?? "",
      useBbcodeColors: !!server.useBbcodeColors,
      showGuildNameInLists: !!server.showGuildNameInLists,
      showUpdatedAtInDescriptions: !!server.showUpdatedAtInDescriptions,

            huntedLoginAlertEnabled: !!server.huntedLoginAlertEnabled,
      huntedLoginAlertPoke: !!server.huntedLoginAlertPoke,
      huntedLoginAlertMessage: !!server.huntedLoginAlertMessage,
      huntedLoginAlertCooldownSec: server.huntedLoginAlertCooldownSec ?? 120,

      guildMassLoginAlertEnabled: !!server.guildMassLoginAlertEnabled,
      guildMassLoginAlertPoke: !!server.guildMassLoginAlertPoke,
      guildMassLoginAlertMessage: !!server.guildMassLoginAlertMessage,
      guildMassLoginThreshold: server.guildMassLoginThreshold ?? 20,
      guildMassLoginWindowSec: server.guildMassLoginWindowSec ?? 60,
      guildMassLoginCooldownSec: server.guildMassLoginCooldownSec ?? 300,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(initialForm);
  }

  async function toggleServer(id: string) {
    await api.patch(`/ts3-servers/${id}/toggle`);
    await load();
  }

  async function deleteServer(id: string) {
    const confirmed = window.confirm("Deseja realmente excluir esta instância?");
    if (!confirmed) return;

    await api.delete(`/ts3-servers/${id}`);
    await load();
  }

  async function testConnection(id: string) {
    await api.post(`/ts3-servers/${id}/test-connection`);
    await load();
  }

  async function reloadWorker() {
    const { data } = await api.post("/system/reload-worker");

    if (data.ok) {
      alert(data.message);
    } else {
      alert(`${data.message}\n\nDetalhe:\n${JSON.stringify(data.detail, null, 2)}`);
    }

    await load();
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <div>
          <h1 style={{ marginTop: 0, marginBottom: 6 }}>Instâncias TS3</h1>
          <p style={{ color: "#94a3b8", margin: 0 }}>
            Cadastre e gerencie todos os TeamSpeaks conectados ao sistema.
          </p>
        </div>

        <button onClick={reloadWorker} style={actionBtn("#2563eb")}>
          Recarregar worker
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "520px 1fr",
          gap: 20,
          alignItems: "start",
          marginTop: 24,
        }}
      >
        <form
          onSubmit={handleSubmit}
          style={{
            background: "#11182d",
            border: "1px solid #1f2937",
            borderRadius: 20,
            padding: 20,
            display: "grid",
            gap: 12,
          }}
        >
          <h2 style={{ marginTop: 0 }}>
            {editingId ? "Editar instância" : "Nova instância"}
          </h2>

          <SectionTitle>Conexão</SectionTitle>
          <Input placeholder="Nome da instância" value={form.name} onChange={(value) => setForm((prev) => ({ ...prev, name: value }))} />
          <Input placeholder="Host" value={form.host} onChange={(value) => setForm((prev) => ({ ...prev, host: value }))} />
          <Input placeholder="Query Port" value={String(form.queryPort)} onChange={(value) => setForm((prev) => ({ ...prev, queryPort: Number(value) || 10011 }))} />
          <Input placeholder="Server Port" value={String(form.serverPort ?? 9987)} onChange={(value) => setForm((prev) => ({ ...prev, serverPort: Number(value) || 9987 }))} />
          <Input placeholder="Nickname" value={form.nickname} onChange={(value) => setForm((prev) => ({ ...prev, nickname: value }))} />
          <Input placeholder="Username" value={form.username} onChange={(value) => setForm((prev) => ({ ...prev, username: value }))} />
          <Input placeholder="Password" value={form.password} onChange={(value) => setForm((prev) => ({ ...prev, password: value }))} />
          <Input placeholder="Virtual Server ID" value={String(form.virtualServerId)} onChange={(value) => setForm((prev) => ({ ...prev, virtualServerId: Number(value) || 1 }))} />

          <SectionTitle>Mensagens e canais</SectionTitle>
          <Input placeholder="Mensagem de boas-vindas" value={form.welcomeMessage ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, welcomeMessage: value }))} />
                    <SectionTitle>Boas-vindas e acesso ao bot</SectionTitle>

          <CheckRow
            label="Ativar mensagem de boas-vindas"
            checked={form.welcomeMessageEnabled}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, welcomeMessageEnabled: checked }))
            }
          />

          <Input
            placeholder="Grupos permitidos para receber boas-vindas (ex: 6,9,12)"
            value={form.welcomeAllowedServerGroups}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, welcomeAllowedServerGroups: value }))
            }
          />

          <Input
            placeholder="Grupos permitidos para usar o chat do bot (ex: 6,9,12)"
            value={form.botChatAllowedServerGroups}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, botChatAllowedServerGroups: value }))
            }
          />
          <Input placeholder="AFK Channel ID" value={form.afkChannelId ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, afkChannelId: value }))} />

          <SectionTitle>Permissões</SectionTitle>
          <Input placeholder="Grupos permitidos para masspoke (ex: 6,9,12)" value={form.allowedMasspokeServerGroups ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, allowedMasspokeServerGroups: value }))} />
          <Input placeholder="Grupos permitidos para AFK (ex: 6,9,12)" value={form.allowedAfkServerGroups ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, allowedAfkServerGroups: value }))} />

          <SectionTitle>Automações de AFK</SectionTitle>
          <CheckRow label="Mover para AFK quando mutar o áudio" checked={form.autoMoveAfkOnOutputMute} onChange={(checked) => setForm((prev) => ({ ...prev, autoMoveAfkOnOutputMute: checked }))} />
          <Input placeholder="Delay do áudio mutado em segundos" value={String(form.autoMoveAfkOnOutputMuteDelaySec)} onChange={(value) => setForm((prev) => ({ ...prev, autoMoveAfkOnOutputMuteDelaySec: Number(value) || 0 }))} />
          <CheckRow label="Mover para AFK quando microfone ficar mutado" checked={form.autoMoveAfkOnMicMute} onChange={(checked) => setForm((prev) => ({ ...prev, autoMoveAfkOnMicMute: checked }))} />
          <Input placeholder="Delay do mic mutado em minutos" value={String(form.autoMoveAfkOnMicMuteDelayMin)} onChange={(value) => setForm((prev) => ({ ...prev, autoMoveAfkOnMicMuteDelayMin: Number(value) || 30 }))} />
          <CheckRow label="Mover para AFK quando ficar ocioso" checked={form.autoMoveAfkOnIdle} onChange={(checked) => setForm((prev) => ({ ...prev, autoMoveAfkOnIdle: checked }))} />
          <Input placeholder="Delay de ociosidade em minutos" value={String(form.autoMoveAfkOnIdleDelayMin)} onChange={(value) => setForm((prev) => ({ ...prev, autoMoveAfkOnIdleDelayMin: Number(value) || 30 }))} />

                    <SectionTitle>Status por descrição</SectionTitle>

          <CheckRow
            label="Ativar parser de descrição"
            checked={form.descriptionParserEnabled}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, descriptionParserEnabled: checked }))
            }
          />

          <Input
            placeholder="Server Group ID - Online"
            value={form.onlineServerGroupId}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, onlineServerGroupId: value }))
            }
          />

          <Input
            placeholder="Server Group ID - Offline"
            value={form.offlineServerGroupId}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, offlineServerGroupId: value }))
            }
          />

          <Input
            placeholder="Server Group ID - Sem descrição"
            value={form.noDescriptionServerGroupId}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, noDescriptionServerGroupId: value }))
            }
          />

          <CheckRow
            label="Remover groups antigos de status"
            checked={form.removeOldStatusGroups}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, removeOldStatusGroups: checked }))
            }
          />

          <Input
            placeholder="Regex da descrição (opcional)"
            value={form.descriptionRegex}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, descriptionRegex: value }))
            }
          />

          <CheckRow
            label="Usar cores BBCode nas descrições"
            checked={form.useBbcodeColors}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, useBbcodeColors: checked }))
            }
          />

          <CheckRow
            label="Mostrar nome da guild nas listas"
            checked={form.showGuildNameInLists}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, showGuildNameInLists: checked }))
            }
          />

          <CheckRow
            label="Mostrar horário de atualização"
            checked={form.showUpdatedAtInDescriptions}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, showUpdatedAtInDescriptions: checked }))
            }
          />

          <SectionTitle>Render de canais</SectionTitle>
          <CheckRow label="Ativar renderer de canais" checked={form.renderChannelsEnabled} onChange={(checked) => setForm((prev) => ({ ...prev, renderChannelsEnabled: checked }))} />
          <Input placeholder="Intervalo de render em segundos" value={String(form.renderIntervalSec)} onChange={(value) => setForm((prev) => ({ ...prev, renderIntervalSec: Number(value) || 60 }))} />
          <Input placeholder="Limite máximo da descrição" value={String(form.maxChannelDescriptionLength)} onChange={(value) => setForm((prev) => ({ ...prev, maxChannelDescriptionLength: Number(value) || 7000 }))} />
          <Input placeholder="IDs dos canais Friend List (ex: 101,102)" value={form.friendListChannelIds ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, friendListChannelIds: value }))} />
          <Input placeholder="IDs dos canais Hunted List (ex: 201,202)" value={form.huntedListChannelIds ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, huntedListChannelIds: value }))} />
          <Input placeholder="ID do canal Friend Stats" value={form.friendStatsChannelId ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, friendStatsChannelId: value }))} />
          <Input placeholder="ID do canal Hunted Stats" value={form.huntedStatsChannelId ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, huntedStatsChannelId: value }))} />
          <Input placeholder="ID do canal Claimed Respawns" value={form.claimedRespawnsChannelId ?? ""} onChange={(value) => setForm((prev) => ({ ...prev, claimedRespawnsChannelId: value }))} />
                    <Input
            placeholder="ID do canal Death History"
            value={form.deathHistoryChannelId ?? ""}
            onChange={(value) => setForm((prev) => ({ ...prev, deathHistoryChannelId: value }))}
          />

                    <SectionTitle>Login Alerts</SectionTitle>

          <CheckRow
            label="Ativar alerta de login para hunted players"
            checked={form.huntedLoginAlertEnabled}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, huntedLoginAlertEnabled: checked }))
            }
          />

          <CheckRow
            label="Hunted login: enviar poke"
            checked={form.huntedLoginAlertPoke}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, huntedLoginAlertPoke: checked }))
            }
          />

          <CheckRow
            label="Hunted login: enviar mensagem privada"
            checked={form.huntedLoginAlertMessage}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, huntedLoginAlertMessage: checked }))
            }
          />
          <SectionTitle>Cooldown hunted login (segundos):</SectionTitle>
          <Input
            placeholder="Cooldown hunted login (segundos)"
            value={String(form.huntedLoginAlertCooldownSec)}
            onChange={(value) =>
              setForm((prev) => ({
                ...prev,
                huntedLoginAlertCooldownSec: Number(value) || 120,
              }))
            }
          />

          <CheckRow
            label="Ativar alerta de mass login por guild"
            checked={form.guildMassLoginAlertEnabled}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, guildMassLoginAlertEnabled: checked }))
            }
          />

          <CheckRow
            label="Mass login: enviar poke"
            checked={form.guildMassLoginAlertPoke}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, guildMassLoginAlertPoke: checked }))
            }
          />

          <CheckRow
            label="Mass login: enviar mensagem privada"
            checked={form.guildMassLoginAlertMessage}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, guildMassLoginAlertMessage: checked }))
            }
          />
          <SectionTitle>Limite de players para mass login:</SectionTitle>
          <Input
            placeholder="Limite de players para mass login"
            value={String(form.guildMassLoginThreshold)}
            onChange={(value) =>
              setForm((prev) => ({
                ...prev,
                guildMassLoginThreshold: Number(value) || 20,
              }))
            }
          />
          <SectionTitle>Janela do mass login (segundos):</SectionTitle>
          <Input
            placeholder="Janela do mass login (segundos)"
            value={String(form.guildMassLoginWindowSec)}
            onChange={(value) =>
              setForm((prev) => ({
                ...prev,
                guildMassLoginWindowSec: Number(value) || 60,
              }))
            }
          />
          <SectionTitle>Cooldown do mass login (segundos):</SectionTitle>
          <Input
            placeholder="Cooldown do mass login (segundos)"
            value={String(form.guildMassLoginCooldownSec)}
            onChange={(value) =>
              setForm((prev) => ({
                ...prev,
                guildMassLoginCooldownSec: Number(value) || 300,
              }))
            }
          />
                    <SectionTitle>Death Poke</SectionTitle>

                    

          <CheckRow
            label="Ativar death poke"
            checked={form.deathPokeEnabled}
            onChange={(checked) => setForm((prev) => ({ ...prev, deathPokeEnabled: checked }))}
          />

                    <CheckRow
            label="Ativar para membros de guild friend"
            checked={form.friendGuildDeathPokeEnabled}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, friendGuildDeathPokeEnabled: checked }))
            }
          />

          <CheckRow
            label="Ativar para membros de guild hunted"
            checked={form.huntedGuildDeathPokeEnabled}
            onChange={(checked) =>
              setForm((prev) => ({ ...prev, huntedGuildDeathPokeEnabled: checked }))
            }
          />

          <CheckRow
            label="Ativar para friend deaths"
            checked={form.friendDeathPokeEnabled}
            onChange={(checked) => setForm((prev) => ({ ...prev, friendDeathPokeEnabled: checked }))}
          />

          <CheckRow
            label="Ativar para hunted deaths"
            checked={form.huntedDeathPokeEnabled}
            onChange={(checked) => setForm((prev) => ({ ...prev, huntedDeathPokeEnabled: checked }))}
          />
          <SectionTitle>Burst size de death poke:</SectionTitle>
          <Input
            placeholder="Burst size de death poke"
            value={String(form.deathPokeBurstSize)}
            onChange={(value) =>
              setForm((prev) => ({
                ...prev,
                deathPokeBurstSize: Number(value) || 5,
              }))
            }
          />
          <SectionTitle>Cooldown do death poke em segundos:</SectionTitle>
          <Input
            placeholder="Cooldown do death poke em segundos"
            value={String(form.deathPokeCooldownSec)}
            onChange={(value) =>
              setForm((prev) => ({
                ...prev,
                deathPokeCooldownSec: Number(value) || 30,
              }))
            }
          />
          <CheckRow label="Instância ativa" checked={form.isEnabled} onChange={(checked) => setForm((prev) => ({ ...prev, isEnabled: checked }))} />

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: 12,
              border: 0,
              borderRadius: 12,
              background: "#2563eb",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            {loading ? "Salvando..." : editingId ? "Salvar alterações" : "Criar instância"}
          </button>

          {editingId ? (
            <button
              type="button"
              onClick={cancelEdit}
              style={{
                padding: 12,
                border: 0,
                borderRadius: 12,
                background: "#475569",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              Cancelar edição
            </button>
          ) : null}
        </form>

        <div
          style={{
            background: "#11182d",
            border: "1px solid #1f2937",
            borderRadius: 20,
            padding: 20,
          }}
        >
          <h2 style={{ marginTop: 0 }}>Instâncias cadastradas</h2>

          <div style={{ display: "grid", gap: 12 }}>
            {servers.map((server) => (
              <div
                key={server.id}
                style={{
                  border: "1px solid #243041",
                  borderRadius: 16,
                  padding: 16,
                  background: "#0b1020",
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 18 }}>{server.name}</div>
                <div style={{ color: "#94a3b8", marginTop: 6 }}>
                  {server.host}:{server.queryPort} · TS:{server.serverPort ?? "-"} · VS ID {server.virtualServerId}
                </div>
                <div style={{ color: "#94a3b8" }}>
                  Nick: {server.nickname} · User: {server.username}
                </div>
                <div style={{ marginTop: 10 }}>
                  Ativa: <strong style={{ color: server.isEnabled ? "#22c55e" : "#ef4444" }}>{server.isEnabled ? "Sim" : "Não"}</strong>
                </div>
                <div>
                  Conexão: <strong style={{ color: statusColor(server.connectionStatus) }}>{server.connectionStatus ?? "DISCONNECTED"}</strong>
                </div>
                <div style={{ color: "#94a3b8", marginTop: 4 }}>
                  Último erro: {server.lastError || "-"}
                </div>

                <div style={{ color: "#94a3b8", marginTop: 10, fontSize: 14 }}>
                  AFK audio mute: {server.autoMoveAfkOnOutputMute ? `ON (${server.autoMoveAfkOnOutputMuteDelaySec}s)` : "OFF"}<br />
                  AFK mic mute: {server.autoMoveAfkOnMicMute ? `ON (${server.autoMoveAfkOnMicMuteDelayMin}min)` : "OFF"}<br />
                  AFK idle: {server.autoMoveAfkOnIdle ? `ON (${server.autoMoveAfkOnIdleDelayMin}min)` : "OFF"}<br />
                  Render channels: {server.renderChannelsEnabled ? `ON (${server.renderIntervalSec}s)` : "OFF"}
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
                  <button onClick={() => editServer(server)} style={actionBtn("#2563eb")}>Editar</button>
                  <button onClick={() => testConnection(server.id)} style={actionBtn("#14b8a6")}>Testar conexão</button>
                  <button onClick={() => toggleServer(server.id)} style={actionBtn("#f59e0b")}>
                    {server.isEnabled ? "Desativar" : "Ativar"}
                  </button>
                  <button onClick={() => deleteServer(server.id)} style={actionBtn("#dc2626")}>Excluir</button>
                </div>
              </div>
            ))}

            {servers.length === 0 ? (
              <div style={{ color: "#94a3b8" }}>Nenhuma instância cadastrada ainda.</div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        marginTop: 8,
        color: "#93c5fd",
        fontWeight: 700,
        fontSize: 14,
      }}
    >
      {children}
    </div>
  );
}

function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

function Input({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        padding: 12,
        borderRadius: 12,
        border: "1px solid #334155",
        background: "#0b1020",
        color: "#fff",
      }}
    />
  );
}

function actionBtn(background: string) {
  return {
    padding: "10px 12px",
    border: 0,
    borderRadius: 10,
    background,
    color: "#fff",
    cursor: "pointer",
  } as const;
}

function statusColor(status?: string) {
  switch (status) {
    case "CONNECTED":
      return "#22c55e";
    case "ERROR":
      return "#ef4444";
    case "CONNECTING":
      return "#f59e0b";
    case "TEST_OK":
      return "#14b8a6";
    case "PENDING":
      return "#a78bfa";
    case "DISABLED":
      return "#94a3b8";
    default:
      return "#e5e7eb";
  }
}