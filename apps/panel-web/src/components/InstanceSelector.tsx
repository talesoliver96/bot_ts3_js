import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { getSelectedInstanceId, setSelectedInstanceId } from "../lib/instance.js";

export function InstanceSelector() {
  const [servers, setServers] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState(getSelectedInstanceId());

  useEffect(() => {
    async function load() {
      const { data } = await api.get("/ts3-servers");
      const list = data.servers ?? [];
      setServers(list);

      if (!selectedId && list.length > 0) {
        const firstId = list[0].id;
        setSelectedId(firstId);
        setSelectedInstanceId(firstId);
      }
    }

    load().catch(console.error);
  }, [selectedId]);

  function handleChange(id: string) {
    setSelectedId(id);
    setSelectedInstanceId(id);
    window.dispatchEvent(new Event("ts3-instance-changed"));
  }

  return (
    <select
      value={selectedId}
      onChange={(e) => handleChange(e.target.value)}
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid #334155",
        background: "#0b1020",
        color: "#fff",
        minWidth: 240,
      }}
    >
      <option value="">Selecione uma instância</option>
      {servers.map((server) => (
        <option key={server.id} value={server.id}>
          {server.name}
        </option>
      ))}
    </select>
  );
}