import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import jwt from "@fastify/jwt";
import { envSchema } from "@suite/shared";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { watchlistRoutes } from "./modules/watchlists/watchlist.routes.js";
import { ts3Routes } from "./modules/ts3/ts3.routes.js";
import { systemRoutes } from "./modules/system/system.routes.js";

const env = envSchema.parse(process.env);

export function buildApp() {
  const app = Fastify({
    logger: {
      transport:
        env.NODE_ENV === "development"
          ? {
              target: "pino-pretty",
              options: { translateTime: true },
            }
          : undefined,
    },
  });

  app.register(cors, {
    origin: true,
    credentials: true,
  });

  app.register(sensible);
  app.register(jwt, {
    secret: env.JWT_SECRET,
  });

  app.decorate("authenticate", async function (request: any, reply: any) {
    try {
      await request.jwtVerify();
    } catch {
      return reply.unauthorized("Token inválido ou ausente.");
    }
  });

  app.get("/health", async () => {
    return { ok: true, service: "admin-api" };
  });

  app.register(authRoutes, { prefix: "/auth" });
  app.register(ts3Routes, { prefix: "/ts3-servers" });
  app.register(watchlistRoutes, { prefix: "/watchlists" });
  app.register(systemRoutes, { prefix: "/system" });

  return app;
}