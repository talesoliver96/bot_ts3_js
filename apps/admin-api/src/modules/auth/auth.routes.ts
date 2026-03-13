import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { prisma } from "@suite/database/client";
import { loginSchema } from "@suite/shared";

export async function authRoutes(app: FastifyInstance) {
  app.post("/login", async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.badRequest(parsed.error.flatten());
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.isActive) {
      return reply.unauthorized("Credenciais inválidas.");
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);

    if (!validPassword) {
      return reply.unauthorized("Credenciais inválidas.");
    }

    const token = await reply.jwtSign({
      sub: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  });

  app.get("/me", { preHandler: [app.authenticate] }, async (request: any) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return { user };
  });
}