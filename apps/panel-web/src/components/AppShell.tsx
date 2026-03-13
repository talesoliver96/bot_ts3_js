import { Link, useLocation, useNavigate } from "react-router-dom";
import { clearAuth, getStoredUser } from "../lib/auth.js";
import type { ReactNode } from "react";
import { InstanceSelector } from "./InstanceSelector.js";

const menu = [
  { to: "/", label: "Dashboard" },
  { to: "/instances", label: "Instâncias TS3" },
  { to: "/watchlists", label: "Watchlists" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getStoredUser();

  function logout() {
    clearAuth();
    navigate("/login");
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside
        style={{
          width: 260,
          background: "#11182d",
          borderRight: "1px solid #1f2937",
          padding: 20,
        }}
      >
        <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 24 }}>
          TS3 Suite
        </div>

        <div style={{ marginBottom: 24, fontSize: 14, color: "#94a3b8" }}>
          {user?.name} · {user?.role}
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {menu.map((item) => {
            const active = location.pathname === item.to;

            return (
              <Link
                key={item.to}
                to={item.to}
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: active ? "#1d4ed8" : "transparent",
                  color: "#fff",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={logout}
          style={{
            marginTop: 24,
            width: "100%",
            border: 0,
            borderRadius: 12,
            padding: "12px 14px",
            background: "#dc2626",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          Sair
        </button>
      </aside>

      <main style={{ flex: 1 }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: 24,
            borderBottom: "1px solid #1f2937",
            background: "#0f172a",
          }}
        >
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>Painel Administrativo</div>
            <div style={{ color: "#94a3b8", marginTop: 4 }}>
              Controle central de múltiplas instâncias TS3
            </div>
          </div>

          <InstanceSelector />
        </header>

        <div style={{ padding: 24 }}>{children}</div>
      </main>
    </div>
  );
}