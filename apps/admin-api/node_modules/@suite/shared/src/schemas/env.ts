import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  DATABASE_URL: z.string().min(1),

  REDIS_URL: z.string().optional().default(""),

  JWT_SECRET: z.string().min(10),

  API_PORT: z.coerce.number().default(3333),
  BOT_PORT: z.coerce.number().default(3334),
  WEB_PORT: z.coerce.number().default(5173),

  TS3_HOST: z.string().min(1),
  TS3_QUERY_PORT: z.coerce.number().default(10011),
  TS3_USERNAME: z.string().min(1),
  TS3_PASSWORD: z.string().min(1),
  TS3_NICKNAME: z.string().min(1),
  TS3_VIRTUAL_SERVER_ID: z.coerce.number().default(1),

  TIBIA_DEFAULT_WORLD: z.string().default("Jadebra"),

  BCRYPT_ROUNDS: z.coerce.number().default(12),
});

export type AppEnv = z.infer<typeof envSchema>;