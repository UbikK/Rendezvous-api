import type { FastifyInstance } from "fastify";
import { requireAuth } from "../hooks/requireAuth.js";
import {
  createCalendar,
  deleteCalendar,
  getCalendar,
  inviteMember,
  listCalendars,
  removeMember,
  updateCalendar,
  upsertUser,
} from "../services/calendarService.js";

export async function calendarRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  // POST /calendars
  app.post<{ Body: { name: string } }>("/calendars", async (request, reply) => {
    await upsertUser(request.user.sub, request.user.email);

    if (!request.body.name?.trim()) {
      return reply.code(400).send({ error: "name is required" });
    }

    const calendar = await createCalendar(request.user.sub, request.body.name.trim());
    return reply.code(201).send(calendar);
  });

  // GET /calendars
  app.get("/calendars", async (request, reply) => {
    await upsertUser(request.user.sub, request.user.email);
    const calendars = await listCalendars(request.user.sub);
    return reply.send(calendars);
  });

  // GET /calendars/:calendarId
  app.get<{ Params: { calendarId: string } }>(
    "/calendars/:calendarId",
    async (request, reply) => {
      await upsertUser(request.user.sub, request.user.email);
      const calendar = await getCalendar(request.params.calendarId, request.user.sub);
      if (!calendar) return reply.code(404).send({ error: "Not found" });
      return reply.send(calendar);
    }
  );

  // PATCH /calendars/:calendarId
  app.patch<{ Params: { calendarId: string }; Body: { name: string } }>(
    "/calendars/:calendarId",
    async (request, reply) => {
      if (!request.body.name?.trim()) {
        return reply.code(400).send({ error: "name is required" });
      }

      const calendar = await updateCalendar(
        request.params.calendarId,
        request.user.sub,
        request.body.name.trim()
      );

      if (!calendar) return reply.code(404).send({ error: "Not found or not owner" });
      return reply.send(calendar);
    }
  );

  // DELETE /calendars/:calendarId
  app.delete<{ Params: { calendarId: string } }>(
    "/calendars/:calendarId",
    async (request, reply) => {
      const deleted = await deleteCalendar(request.params.calendarId, request.user.sub);
      if (!deleted) return reply.code(404).send({ error: "Not found or not owner" });
      return reply.code(204).send();
    }
  );

  // POST /calendars/:calendarId/members
  app.post<{ Params: { calendarId: string }; Body: { email: string } }>(
    "/calendars/:calendarId/members",
    async (request, reply) => {
      if (!request.body.email?.trim()) {
        return reply.code(400).send({ error: "email is required" });
      }

      const result = await inviteMember(
        request.params.calendarId,
        request.user.sub,
        request.body.email.trim()
      );

      if ("error" in result) {
        const status =
          result.error === "not_owner"
            ? 403
            : result.error === "user_not_found"
            ? 404
            : 409;
        return reply.code(status).send({ error: result.error });
      }

      return reply.code(201).send({ memberId: result.memberId });
    }
  );

  // DELETE /calendars/:calendarId/members/:memberId
  app.delete<{ Params: { calendarId: string; memberId: string } }>(
    "/calendars/:calendarId/members/:memberId",
    async (request, reply) => {
      const result = await removeMember(
        request.params.calendarId,
        request.user.sub,
        request.params.memberId
      );

      if ("error" in result) return reply.code(403).send({ error: result.error });
      if (!result.removed) return reply.code(404).send({ error: "Member not found" });
      return reply.code(204).send();
    }
  );
}
