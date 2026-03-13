import { useEffect, useState } from "react";
import { api } from "../lib/api.js";

export function DashboardPage() {
  const [servers, setServers] = useState<any[]>([]);
  const [me, setMe] = useState<any>(null);
  const [worker, setWorker] = useState<any>(null);

  useEffect(() => {
    async function load() {
      const [serversRes, meRes, workerRes] = await Promise.all([
        api.get("/ts3-servers"),
        api.get("/auth/me"),
        api.get("/system/worker-status"),
      ]);

      setServers(serversRes.data.servers ?? []);
      setMe(meRes.data.user ?? null);
      setWorker(workerRes.data ?? null);
    }

    load().catch(console.error);
  }, []);

  const enabled = servers.filter((item) => item.isEnabled).length;
  const disabled = servers.length - enabled;
  const connected = servers.filter((item) => item.connectionStatus === "CONNECTED").length;
  const error = servers.filter((item) => item.connectionStatus === "ERROR").length;

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Dashboard</h1>
      <p style={{ color: "#94a3b8" }}>
        Visão geral do seu sistema TS3 multi-instância.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 16,
          marginTop: 24,
        }}
      >
        <Card title="Total de instâncias" value={servers.length} />
        <Card title="Instâncias ativas" value={enabled} />
        <Card title="Conectadas" value={connected} />
        <Card title="Com erro" value={error} />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 16,
          marginTop: 24,
        }}
      >
        <Panel title="Usuário logado">
          <div>Nome: {me?.name ?? "-"}</div>
          <div>E-mail: {me?.email ?? "-"}</div>
          <div>Role: {me?.role ?? "-"}</div>
        </Panel>

        <Panel title="Status do worker">
          <div>Modo: {worker?.mode ?? "-"}</div>
          <div>Observação: {worker?.note ?? "-"}</div>
        </Panel>
      </div>
    </div>
  );
}

function Card({ title, value }: { title: string; value: string | number }) {
  return (
    <div
      style={{
        background: "#11182d",
        border: "1px solid #1f2937",
        borderRadius: 20,
        padding: 20,
      }}
    >
      <div style={{ color: "#94a3b8", marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 28, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        background: "#11182d",
        border: "1px solid #1f2937",
        borderRadius: 20,
        padding: 20,
      }}
    >
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      <div style={{ display: "grid", gap: 8 }}>{children}</div>
    </div>
  );
}