import fastifyJwt from "@fastify/jwt";
import type { FastifyInstance } from "fastify";

export interface SupabaseJwtPayload {
    sub: string;
    email: string;
    role: string;
    iat: number;
    exp: number;
}

declare module "@fastify/jwt" {
    interface FastifyJWT {
        payload: SupabaseJwtPayload;
        user: SupabaseJwtPayload;
    }
}

export async function registerAuth(app: FastifyInstance): Promise<void> {
    app.register(fastifyJwt, {
        secret: app.config.SUPABASE_JWT_SECRET,
    });
}
