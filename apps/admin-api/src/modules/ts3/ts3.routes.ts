import type { FastifyInstance } from "fastify";
import { prisma } from "@suite/database/client";
import { createTs3ServerSchema, updateTs3ServerSchema } from "@suite/shared";

export async function ts3Routes(app: FastifyInstance) {
  app.get("/", { preHandler: [app.authenticate] }, async () => {
    const servers = await prisma.ts3Server.findMany({
      orderBy: { createdAt: "desc" },
    });

    return { servers };
  });

  app.get("/:id", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const server = await prisma.ts3Server.findUnique({
      where: { id: request.params.id },
    });

    if (!server) {
      return reply.notFound("Instância não encontrada.");
    }

    return { server };
  });

  app.post("/", { preHandler: [app.authenticate] }, async (request, reply) => {
    const parsed = createTs3ServerSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.badRequest(parsed.error.flatten());
    }

    const server = await prisma.ts3Server.create({
      data: {
        ...parsed.data,
        serverPort: parsed.data.serverPort ?? null,
        welcomeMessage: parsed.data.welcomeMessage ?? null,
        afkChannelId: parsed.data.afkChannelId ?? null,
        connectionStatus: parsed.data.isEnabled ? "PENDING" : "DISABLED",
      },
    });

    return reply.code(201).send({ server });
  });

  app.put("/:id", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const parsed = updateTs3ServerSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.badRequest(parsed.error.flatten());
    }

    const existing = await prisma.ts3Server.findUnique({
      where: { id: request.params.id },
    });

    if (!existing) {
      return reply.notFound("Instância não encontrada.");
    }

    const server = await prisma.ts3Server.update({
      where: { id: request.params.id },
      data: {
        ...parsed.data,
      },
    });

    return { server };
  });

  app.patch("/:id/toggle", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const existing = await prisma.ts3Server.findUnique({
      where: { id: request.params.id },
    });

    if (!existing) {
      return reply.notFound("Instância não encontrada.");
    }

    const enabled = !existing.isEnabled;

    const server = await prisma.ts3Server.update({
      where: { id: request.params.id },
      data: {
        isEnabled: enabled,
        connectionStatus: enabled ? "PENDING" : "DISABLED",
      },
    });

    return { server };
  });

  app.post("/:id/test-connection", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const existing = await prisma.ts3Server.findUnique({
      where: { id: request.params.id },
    });

    if (!existing) {
      return reply.notFound("Instância não encontrada.");
    }

    const server = await prisma.ts3Server.update({
      where: { id: request.params.id },
      data: {
        connectionStatus: "TEST_OK",
        lastConnectedAt: new Date(),
        lastError: null,
      },
    });

    return {
      ok: true,
      message: "Teste simulado com sucesso. Na próxima etapa isso será conexão TS3 real.",
      server,
    };
  });

  app.delete("/:id", { preHandler: [app.authenticate] }, async (request: any, reply) => {
    const existing = await prisma.ts3Server.findUnique({
      where: { id: request.params.id },
    });

    if (!existing) {
      return reply.notFound("Instância não encontrada.");
    }

    await prisma.ts3Server.delete({
      where: { id: request.params.id },
    });

    return reply.code(204).send();
  });
}