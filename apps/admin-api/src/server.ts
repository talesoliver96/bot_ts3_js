import { buildApp } from "./app.js";
import { envSchema } from "@suite/shared";
import "dotenv/config";

const env = envSchema.parse(process.env);
const app = buildApp();

app.listen({ port: env.API_PORT, host: "0.0.0.0" }).then(() => {
  app.log.info(`Admin API rodando na porta ${env.API_PORT}`);
});