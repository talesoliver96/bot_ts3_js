import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api.js";
import { setAuth, getToken } from "../lib/auth.js";
import { Navigate } from "react-router-dom";

export function LoginPage() {
  const navigate = useNavigate();
  const token = getToken();

  const [email, setEmail] = useState("admin@local.dev");
  const [password, setPassword] = useState("Admin123456!");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (token) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data } = await api.post("/auth/login", {
        email,
        password,
      });

      setAuth(data.token, data.user);
      navigate("/");
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Falha ao entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: 420,
          background: "#11182d",
          border: "1px solid #1f2937",
          borderRadius: 20,
          padding: 24,
        }}
      >
        <h1 style={{ marginTop: 0 }}>Entrar no painel</h1>
        <p style={{ color: "#94a3b8", marginBottom: 20 }}>
          Super admin e gestão multi-instância TS3.
        </p>

        <div style={{ display: "grid", gap: 14 }}>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail"
            style={{
              padding: 12,
              borderRadius: 12,
              border: "1px solid #334155",
              background: "#0b1020",
              color: "#fff",
            }}
          />

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Senha"
            style={{
              padding: 12,
              borderRadius: 12,
              border: "1px solid #334155",
              background: "#0b1020",
              color: "#fff",
            }}
          />

          {error ? (
            <div
              style={{
                background: "#7f1d1d",
                color: "#fecaca",
                padding: 12,
                borderRadius: 12,
              }}
            >
              {error}
            </div>
          ) : null}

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
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </div>
      </form>
    </div>
  );
}