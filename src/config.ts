import fastifyEnv from "@fastify/env";
import type { FastifyInstance } from "fastify";

const schema = {
  type: "object",
  required: ["DB_PASSWORD"],
  properties: {
    PORT: { type: "integer", default: 3000 },
    DB_PASSWORD: { type: "string" },
  },
};

declare module "fastify" {
  interface FastifyInstance {
    config: {
      PORT: number;
      DB_PASSWORD: string;
    };
  }
}

export async function registerConfig(app: FastifyInstance): Promise<void> {
  await app.register(fastifyEnv, { schema, dotenv: true });
}
