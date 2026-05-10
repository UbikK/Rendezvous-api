import type { FastifyInstance } from "fastify";
import { requireAuth } from "../hooks/requireAuth.js";

export async function meRoutes(app: FastifyInstance): Promise<void> {
  app.get("/me", { preHandler: requireAuth }, async (request, reply) => {
    return reply.send({ id: request.user.sub, email: request.user.email });
  });
}
