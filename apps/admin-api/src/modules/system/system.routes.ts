import type { FastifyInstance } from "fastify";
import axios from "axios";
import { envSchema } from "@suite/shared";

const env = envSchema.parse(process.env);

export async function systemRoutes(app: FastifyInstance) {
  app.post("/reload-worker", { preHandler: [app.authenticate] }, async () => {
    try {
      const { data } = await axios.post(
        `http://127.0.0.1:${env.BOT_PORT}/reload`,
        {},
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      return {
        ok: true,
        message: "Worker recarregado com sucesso.",
        detail: data,
      };
    } catch (error: any) {
      return {
        ok: false,
        message: "Falha ao recarregar worker.",
        detail:
          error?.response?.data ??
          error?.message ??
          "Erro desconhecido",
      };
    }
  });

  app.get("/worker-status", { preHandler: [app.authenticate] }, async () => {
    try {
      const { data } = await axios.get(`http://127.0.0.1:${env.BOT_PORT}/health`);
      return data;
    } catch {
      return {
        ok: false,
        service: "bot-worker",
        instances: 0,
      };
    }
  });
}