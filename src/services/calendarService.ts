import pool from "../db/pool.js";

export interface Calendar {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
}

export interface CalendarMember {
  user_id: string;
  email: string;
  invited_by: string;
  joined_at: string;
}

// Ensures a user row exists in public.users (called on authenticated requests).
export async function upsertUser(id: string, email: string): Promise<void> {
  await pool.query(
    `insert into public.users (id, email)
     values ($1, $2)
     on conflict (id) do nothing`,
    [id, email]
  );
}

export async function createCalendar(
  ownerId: string,
  name: string
): Promise<Calendar> {
  const { rows } = await pool.query<Calendar>(
    `insert into public.calendars (name, owner_id)
     values ($1, $2)
     returning *`,
    [name, ownerId]
  );
  return rows[0]!;
}

// Returns all calendars the user owns or is a member of.
export async function listCalendars(userId: string): Promise<Calendar[]> {
  const { rows } = await pool.query<Calendar>(
    `select c.*
     from public.calendars c
     where c.owner_id = $1
     union
     select c.*
     from public.calendars c
     join public.calendar_members cm on cm.calendar_id = c.id
     where cm.user_id = $1
     order by created_at desc`,
    [userId]
  );
  return rows;
}

export async function getCalendar(
  calendarId: string,
  userId: string
): Promise<Calendar | null> {
  const { rows } = await pool.query<Calendar>(
    `select c.*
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
  return rows[0] ?? null;
}

export async function updateCalendar(
  calendarId: string,
  ownerId: string,
  name: string
): Promise<Calendar | null> {
  const { rows } = await pool.query<Calendar>(
    `update public.calendars
     set name = $1
     where id = $2 and owner_id = $3
     returning *`,
    [name, calendarId, ownerId]
  );
  return rows[0] ?? null;
}

export async function deleteCalendar(
  calendarId: string,
  ownerId: string
): Promise<boolean> {
  const { rowCount } = await pool.query(
    `delete from public.calendars
     where id = $1 and owner_id = $2`,
    [calendarId, ownerId]
  );
  return (rowCount ?? 0) > 0;
}

export async function inviteMember(
  calendarId: string,
  ownerId: string,
  email: string
): Promise<{ error: "not_owner" | "user_not_found" | "already_member" } | { memberId: string }> {
  // Verify the requester is the owner
  const { rows: ownerRows } = await pool.query(
    `select id from public.calendars where id = $1 and owner_id = $2`,
    [calendarId, ownerId]
  );
  if (ownerRows.length === 0) return { error: "not_owner" };

  // Look up the invitee by email in public.users
  const { rows: userRows } = await pool.query<{ id: string }>(
    `select id from public.users where email = $1`,
    [email]
  );
  if (userRows.length === 0) return { error: "user_not_found" };

  const inviteeId = userRows[0]!.id;

  // Guard: owner cannot be added as a member
  if (inviteeId === ownerId) return { error: "already_member" };

  const { rowCount } = await pool.query(
    `insert into public.calendar_members (calendar_id, user_id, invited_by)
     values ($1, $2, $3)
     on conflict do nothing`,
    [calendarId, inviteeId, ownerId]
  );

  if ((rowCount ?? 0) === 0) return { error: "already_member" };

  return { memberId: inviteeId };
}

export async function removeMember(
  calendarId: string,
  ownerId: string,
  memberId: string
): Promise<{ error: "not_owner" } | { removed: boolean }> {
  const { rows: ownerRows } = await pool.query(
    `select id from public.calendars where id = $1 and owner_id = $2`,
    [calendarId, ownerId]
  );
  if (ownerRows.length === 0) return { error: "not_owner" };

  const { rowCount } = await pool.query(
    `delete from public.calendar_members
     where calendar_id = $1 and user_id = $2`,
    [calendarId, memberId]
  );
  return { removed: (rowCount ?? 0) > 0 };
}
