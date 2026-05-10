import pool from "../db/pool.js";

export interface CalendarEvent {
  id: string;
  calendar_id: string;
  created_by: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  created_at: string;
}

// Returns true if the user is the calendar owner or a member.
async function isCalendarParticipant(
  calendarId: string,
  userId: string
): Promise<boolean> {
  const { rows } = await pool.query(
    `select 1
     from public.calendars c
     where c.id = $1
       and (
         c.owner_id = $2
         or exists (
           select 1 from public.calendar_members cm
           where cm.calendar_id = c.id and cm.user_id = $2
         )
       )`,
    [calendarId, userId]
  );
  return rows.length > 0;
}

export async function createEvent(
  calendarId: string,
  userId: string,
  data: { title: string; description?: string; starts_at: string; ends_at: string }
): Promise<CalendarEvent | { error: "forbidden" }> {
  const allowed = await isCalendarParticipant(calendarId, userId);
  if (!allowed) return { error: "forbidden" };

  const { rows } = await pool.query<CalendarEvent>(
    `insert into public.events (calendar_id, created_by, title, description, starts_at, ends_at)
     values ($1, $2, $3, $4, $5, $6)
     returning *`,
    [calendarId, userId, data.title, data.description ?? null, data.starts_at, data.ends_at]
  );
  return rows[0]!;
}

export async function listEvents(
  calendarId: string,
  userId: string
): Promise<CalendarEvent[] | { error: "forbidden" }> {
  const allowed = await isCalendarParticipant(calendarId, userId);
  if (!allowed) return { error: "forbidden" };

  const { rows } = await pool.query<CalendarEvent>(
    `select * from public.events
     where calendar_id = $1
     order by starts_at asc`,
    [calendarId]
  );
  return rows;
}

export async function getEvent(
  calendarId: string,
  eventId: string,
  userId: string
): Promise<CalendarEvent | { error: "forbidden" } | null> {
  const allowed = await isCalendarParticipant(calendarId, userId);
  if (!allowed) return { error: "forbidden" };

  const { rows } = await pool.query<CalendarEvent>(
    `select * from public.events where id = $1 and calendar_id = $2`,
    [eventId, calendarId]
  );
  return rows[0] ?? null;
}

export async function updateEvent(
  calendarId: string,
  eventId: string,
  userId: string,
  data: { title?: string; description?: string; starts_at?: string; ends_at?: string }
): Promise<CalendarEvent | { error: "forbidden" | "not_found" }> {
  const allowed = await isCalendarParticipant(calendarId, userId);
  if (!allowed) return { error: "forbidden" };

  // Only the event creator can update
  const { rows } = await pool.query<CalendarEvent>(
    `update public.events
     set
       title       = coalesce($1, title),
       description = coalesce($2, description),
       starts_at   = coalesce($3, starts_at),
       ends_at     = coalesce($4, ends_at)
     where id = $5
       and calendar_id = $6
       and created_by = $7
     returning *`,
    [
      data.title ?? null,
      data.description ?? null,
      data.starts_at ?? null,
      data.ends_at ?? null,
      eventId,
      calendarId,
      userId,
    ]
  );

  if (rows.length === 0) return { error: "not_found" };
  return rows[0]!;
}

export async function deleteEvent(
  calendarId: string,
  eventId: string,
  userId: string
): Promise<{ error: "forbidden" | "not_found" } | { deleted: true }> {
  const allowed = await isCalendarParticipant(calendarId, userId);
  if (!allowed) return { error: "forbidden" };

  // Allow deletion if user is the event creator OR the calendar owner
  const { rowCount } = await pool.query(
    `delete from public.events e
     using public.calendars c
     where e.id = $1
       and e.calendar_id = $2
       and c.id = $2
       and (e.created_by = $3 or c.owner_id = $3)`,
    [eventId, calendarId, userId]
  );

  if ((rowCount ?? 0) === 0) return { error: "not_found" };
  return { deleted: true };
}
