import type { FastifyInstance } from "fastify";
import { requireAuth } from "../hooks/requireAuth.js";
import {
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  updateEvent,
} from "../services/eventService.js";

interface EventParams {
  calendarId: string;
}

interface EventWithIdParams {
  calendarId: string;
  eventId: string;
}

interface CreateEventBody {
  title: string;
  description?: string;
  starts_at: string;
  ends_at: string;
}

interface UpdateEventBody {
  title?: string;
  description?: string;
  starts_at?: string;
  ends_at?: string;
}

export async function eventRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  // POST /calendars/:calendarId/events
  app.post<{ Params: EventParams; Body: CreateEventBody }>(
    "/calendars/:calendarId/events",
    async (request, reply) => {
      const { title, description, starts_at, ends_at } = request.body;

      if (!title?.trim() || !starts_at || !ends_at) {
        return reply.code(400).send({ error: "title, starts_at and ends_at are required" });
      }

      const result = await createEvent(request.params.calendarId, request.user.sub, {
        title: title.trim(),
        description,
        starts_at,
        ends_at,
      });

      if ("error" in result) return reply.code(403).send({ error: result.error });
      return reply.code(201).send(result);
    }
  );

  // GET /calendars/:calendarId/events
  app.get<{ Params: EventParams }>(
    "/calendars/:calendarId/events",
    async (request, reply) => {
      const result = await listEvents(request.params.calendarId, request.user.sub);
      if ("error" in result) return reply.code(403).send({ error: result.error });
      return reply.send(result);
    }
  );

  // GET /calendars/:calendarId/events/:eventId
  app.get<{ Params: EventWithIdParams }>(
    "/calendars/:calendarId/events/:eventId",
    async (request, reply) => {
      const result = await getEvent(
        request.params.calendarId,
        request.params.eventId,
        request.user.sub
      );

      if (result === null) return reply.code(404).send({ error: "Not found" });
      if ("error" in result) return reply.code(403).send({ error: result.error });
      return reply.send(result);
    }
  );

  // PATCH /calendars/:calendarId/events/:eventId
  app.patch<{ Params: EventWithIdParams; Body: UpdateEventBody }>(
    "/calendars/:calendarId/events/:eventId",
    async (request, reply) => {
      const result = await updateEvent(
        request.params.calendarId,
        request.params.eventId,
        request.user.sub,
        request.body
      );

      if ("error" in result) {
        const status = result.error === "forbidden" ? 403 : 404;
        return reply.code(status).send({ error: result.error });
      }

      return reply.send(result);
    }
  );

  // DELETE /calendars/:calendarId/events/:eventId
  app.delete<{ Params: EventWithIdParams }>(
    "/calendars/:calendarId/events/:eventId",
    async (request, reply) => {
      const result = await deleteEvent(
        request.params.calendarId,
        request.params.eventId,
        request.user.sub
      );

      if ("error" in result) {
        const status = result.error === "forbidden" ? 403 : 404;
        return reply.code(status).send({ error: result.error });
      }

      return reply.code(204).send();
    }
  );
}
