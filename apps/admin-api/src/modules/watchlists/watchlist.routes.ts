import type { FastifyInstance } from "fastify";
import { prisma } from "@suite/database/client";
import { createWatchlistEntrySchema } from "@suite/shared";

export async function watchlistRoutes(app: FastifyInstance) {
  app.get("/", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const ts3ServerId = request.query.ts3ServerId as string | undefined;

    if (!ts3ServerId) {
      return reply.badRequest("ts3ServerId é obrigatório.");
    }

    const entries = await prisma.watchlistEntry.findMany({
      where: { ts3ServerId },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });

    return { entries };
  });

  app.post("/", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const parsed = createWatchlistEntrySchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.badRequest(parsed.error.flatten());
    }

    const ts3ServerId = request.body?.ts3ServerId;

    if (!ts3ServerId) {
      return reply.badRequest("ts3ServerId é obrigatório.");
    }

    const entry = await prisma.watchlistEntry.create({
      data: {
        ...parsed.data,
        ts3ServerId,
      },
    });

    return reply.code(201).send({ entry });
  });

  app.delete("/:id", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    await prisma.watchlistEntry.delete({
      where: { id: request.params.id },
    });

    return reply.code(204).send();
  });
}