import pg from "pg";

// Single pool instance shared across the app.
// DATABASE_URL is validated at startup by @fastify/env before this is used.
const pool = new pg.Pool({
  connectionString: process.env["DATABASE_URL"],
  max: 10,
});

export default pool;
