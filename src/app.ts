import Fastify from "fastify";
import { registerConfig } from "./config.js";
import { registerAuth } from "./plugins/auth.js";
import { healthRoutes } from "./routes/health.js";
import { meRoutes } from "./routes/me.js";

export async function buildApp() {
    const app = Fastify({ logger: true });

    await registerConfig(app);
    await registerAuth(app);

    await app.register(healthRoutes);
    await app.register(meRoutes);

    return app;
}
