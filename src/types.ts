// This file exists solely to apply the @fastify/jwt module augmentation globally.
// Import it once in app.ts and request.user will be typed everywhere.
import type { SupabaseJwtPayload } from "./plugins/auth.js";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: SupabaseJwtPayload;
    user: SupabaseJwtPayload;
  }
}
