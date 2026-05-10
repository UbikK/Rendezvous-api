import Fastify from "fastify";
import { registerConfig } from "./config.js";
import { healthRoutes } from "./routes/health.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  await registerConfig(app);
  await app.register(healthRoutes);

  return app;
}
