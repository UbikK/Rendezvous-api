import fastifyEnv from "@fastify/env";
import type { FastifyInstance } from "fastify";

const schema = {
  type: "object",
  required: ["DB_PASSWORD", "SUPABASE_URL", "SUPABASE_JWT_SECRET"],
  properties: {
    PORT: { type: "integer", default: 3000 },
    DB_PASSWORD: { type: "string" },
    SUPABASE_URL: { type: "string" },
    SUPABASE_JWT_SECRET: { type: "string" },
  },
};

declare module "fastify" {
  interface FastifyInstance {
    config: {
      PORT: number;
      DB_PASSWORD: string;
      SUPABASE_URL: string;
      SUPABASE_JWT_SECRET: string;
    };
  }
}

export async function registerConfig(app: FastifyInstance): Promise<void> {
  await app.register(fastifyEnv, { schema, dotenv: true });
}
