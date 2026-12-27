import { and, desc, eq } from 'drizzle-orm';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Engine } from '@botgambit/shared';
import type { AppOptions } from '../app.ts';
import { requireUser } from '../auth/requireUser.ts';
import { isUniqueViolation } from '../db/client.ts';
import { engineFiles, engines } from '../db/schema.ts';
import { readId } from './ids.ts';

const MAX_NAME_LENGTH = 60;

const engineColumns = {
  id: engines.id,
  name: engines.name,
  reportedName: engines.reportedName,
  author: engines.author,
  fileName: engines.fileName,
  platform: engines.platform,
  sizeBytes: engines.sizeBytes,
  createdAt: engines.createdAt,
};
const toEngine = (row: Omit<Engine, 'createdAt'> & { createdAt: Date }): Engine => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
});

/** Names come from users and from the engines themselves, so strip control characters and limit the length. */
const cleanName = (text: string) => text.replace(/\p{Cc}/gu, '').trim().slice(0, MAX_NAME_LENGTH);

export function engineRoutes(app: FastifyInstance, { db, runner }: AppOptions) {
  app.addHook('onRequest', requireUser(db));

  app.get('/api/engines', async (request) => {
    const rows = await db
      .select(engineColumns)
      .from(engines)
      .where(eq(engines.userId, request.user.id))
      .orderBy(desc(engines.createdAt));
    return rows.map(toEngine);
  });

  app.post('/api/engines', async (request, reply) => {
    const { file, fileName, name } = await readUpload(request);
    if (!file || file.length === 0) return reply.code(400).send({ error: 'Choose an engine file to upload.' });

    let check;
    try {
      check = await runner.check(file);
    } catch (error) {
      request.log.error(error);
      return reply.code(503).send({ error: 'The engine runner is not available right now. Try again in a moment.' });
    }
    if ('error' in check) return reply.code(422).send(check);

    const reportedName = cleanName(check.reportedName);
    const chosenName = name || reportedName || cleanName(fileName.replace(/\.[^.]+$/, '')) || 'Unnamed engine';
    try {
      const engine = await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(engines)
          .values({
            userId: request.user.id,
            name: chosenName,
            reportedName,
            author: check.author === null ? null : cleanName(check.author),
            fileName,
            platform: check.platform,
            sizeBytes: file.length,
          })
          .returning(engineColumns);
        await tx.insert(engineFiles).values({ engineId: row!.id, data: file });
        return row!;
      });
      return reply.code(201).send(toEngine(engine));
    } catch (error) {
      if (isUniqueViolation(error)) {
        return reply.code(409).send({ error: `You already have an engine called “${chosenName}”. Give this one another name.` });
      }
      throw error;
    }
  });

  app.delete('/api/engines/:id', async (request, reply) => {
    const id = readId(request.params);
    const deleted = id
      ? await db
          .delete(engines)
          .where(and(eq(engines.id, id), eq(engines.userId, request.user.id)))
          .returning({ id: engines.id })
      : [];
    if (deleted.length === 0) return reply.code(404).send({ error: 'That engine does not exist.' });
    return reply.code(204).send();
  });
}

async function readUpload(request: FastifyRequest) {
  let file: Buffer | null = null;
  let fileName = '';
  let name = '';
  if (request.isMultipart()) {
    for await (const part of request.parts()) {
      if (part.type === 'file') {
        file = await part.toBuffer();
        fileName = cleanName(part.filename);
      } else if (part.fieldname === 'name') {
        name = cleanName(String(part.value));
      }
    }
  }
  return { file, fileName, name };
}
