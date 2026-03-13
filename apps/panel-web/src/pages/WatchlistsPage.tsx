import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { getSelectedInstanceId } from "../lib/instance.js";

export function WatchlistsPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [selectedServerId, setSelectedServerId] = useState(getSelectedInstanceId());
  const [form, setForm] = useState({
    type: "FRIEND_PLAYER",
    name: "",
    label: "",
    world: "",
    guildName: "",
    isEnabled: true,
  });

  async function loadEntries(serverId: string) {
    if (!serverId) {
      setEntries([]);
      return;
    }

    const { data } = await api.get(`/watchlists?ts3ServerId=${serverId}`);
    setEntries(data.entries ?? []);
  }

  useEffect(() => {
    const sync = () => {
      const id = getSelectedInstanceId();
      setSelectedServerId(id);
      loadEntries(id).catch(console.error);
    };

    sync();
    window.addEventListener("ts3-instance-changed", sync);

    return () => {
      window.removeEventListener("ts3-instance-changed", sync);
    };
  }, []);

  async function createEntry(e: React.FormEvent) {
    e.preventDefault();

    if (!selectedServerId) {
      alert("Selecione uma instância no topo do painel.");
      return;
    }

    await api.post("/watchlists", {
      ...form,
      ts3ServerId: selectedServerId,
    });

    setForm({
      type: "FRIEND_PLAYER",
      name: "",
      label: "",
      world: "",
      guildName: "",
      isEnabled: true,
    });

    await loadEntries(selectedServerId);
  }

  async function removeEntry(id: string) {
    await api.delete(`/watchlists/${id}`);
    await loadEntries(selectedServerId);
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Watchlists</h1>
      <p style={{ color: "#94a3b8" }}>
        Friend, hunted, guilds e prioridades da instância selecionada no topo.
      </p>

      {!selectedServerId ? (
        <div
          style={{
            marginTop: 20,
            padding: 16,
            borderRadius: 16,
            background: "#7c2d12",
            color: "#fed7aa",
          }}
        >
          Selecione uma instância no topo do painel para gerenciar as watchlists.
        </div>
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "420px 1fr",
          gap: 20,
          alignItems: "start",
          marginTop: 20,
        }}
      >
        <form
          onSubmit={createEntry}
          style={{
            background: "#11182d",
            border: "1px solid #1f2937",
            borderRadius: 20,
            padding: 20,
            display: "grid",
            gap: 12,
          }}
        >
          <h2 style={{ marginTop: 0 }}>Nova entrada</h2>

          <select
            value={form.type}
            onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
            style={inputStyle}
          >
            <option value="FRIEND_PLAYER">Friend Player</option>
            <option value="HUNTED_PLAYER">Hunted Player</option>
            <option value="FRIEND_GUILD">Friend Guild</option>
            <option value="HUNTED_GUILD">Hunted Guild</option>
            <option value="PRIORITY_PLAYER">Priority Player</option>
            <option value="NEUTRAL_PLAYER">Neutral Player</option>
          </select>

          <input
            placeholder="Nome"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            style={inputStyle}
          />
          <input
            placeholder="Label"
            value={form.label}
            onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
            style={inputStyle}
          />
          <input
            placeholder="World"
            value={form.world}
            onChange={(e) => setForm((prev) => ({ ...prev, world: e.target.value }))}
            style={inputStyle}
          />
          <input
            placeholder="Guild Name"
            value={form.guildName}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, guildName: e.target.value }))
            }
            style={inputStyle}
          />

          <button
            type="submit"
            style={{
              padding: 12,
              border: 0,
              borderRadius: 12,
              background: "#2563eb",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            Adicionar
          </button>
        </form>

        <div
          style={{
            background: "#11182d",
            border: "1px solid #1f2937",
            borderRadius: 20,
            padding: 20,
          }}
        >
          <h2 style={{ marginTop: 0 }}>Itens da watchlist</h2>

          <div style={{ display: "grid", gap: 12 }}>
            {entries.map((entry) => (
              <div
                key={entry.id}
                style={{
                  border: "1px solid #243041",
                  borderRadius: 16,
                  padding: 16,
                  background: "#0b1020",
                }}
              >
                <div style={{ fontWeight: 700 }}>{entry.name}</div>
                <div style={{ color: "#94a3b8", marginTop: 4 }}>{entry.type}</div>
                <div style={{ color: "#94a3b8" }}>
                  World: {entry.world || "-"} · Guild: {entry.guildName || "-"}
                </div>

                <button
                  onClick={() => removeEntry(entry.id)}
                  style={{
                    marginTop: 12,
                    padding: "10px 12px",
                    border: 0,
                    borderRadius: 10,
                    background: "#dc2626",
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Remover
                </button>
              </div>
            ))}

            {entries.length === 0 ? (
              <div style={{ color: "#94a3b8" }}>
                Nenhuma entrada cadastrada para esta instância.
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  padding: 12,
  borderRadius: 12,
  border: "1px solid #334155",
  background: "#0b1020",
  color: "#fff",
} as const;