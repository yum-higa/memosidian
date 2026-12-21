import { type FastifyInstance } from 'fastify';
import { appendToFile, createFile, deleteFile, getOwnedFile, listFiles, updateFile } from '../services/files';
import {
    appendFileSchema,
    createFileSchema,
    deleteFileSchema,
    getFileSchema,
    listFilesSchema,
    updateFileSchema
} from '../schemas/file.schema';
import type { AppendFileBody, CreateFileBody, FileParams, ListFilesQuery, UpdateFileBody } from '../types/file';
import { Forbidden } from '../errors';

export default async function fileRoutes (fastify: FastifyInstance){
    fastify.get<{ Querystring: ListFilesQuery }>('/', { schema: listFilesSchema }, async (request) => {
        const user = request.user;
        if (!user) throw new Forbidden();
        const { folderId } = request.query;
        // 空文字は「フォルダ未所属のみ」の意味なので null に変換する
        return listFiles(user.userId, folderId === '' ? null : folderId);
    });

    fastify.get<{ Params: FileParams }>('/:id', { schema: getFileSchema }, async (request) => {
        const user = request.user;
        if (!user) throw new Forbidden();
        const { id } = request.params;
        return getOwnedFile(user.userId, id);
    });

    fastify.post<{ Body: CreateFileBody }>('/', { schema: createFileSchema }, async (request, reply) => {
        const user = request.user;
        if (!user) throw new Forbidden();
        const { name, content, folderId } = request.body;
        const file = await createFile(user.userId, name, content ?? '', folderId ?? null);
        return reply.status(201).send(file);
    });

    fastify.patch<{ Params: FileParams, Body: UpdateFileBody }>('/:id', { schema: updateFileSchema }, async (request) => {
        const user = request.user;
        if (!user) throw new Forbidden();
        const { id } = request.params;
        return updateFile(user.userId, id, request.body);
    });

    fastify.delete<{ Params: FileParams }>('/:id', { schema: deleteFileSchema }, async (request, reply) => {
        const user = request.user;
        if (!user) throw new Forbidden();
        const { id } = request.params;
        await deleteFile(user.userId, id);
        return reply.status(204).send();
    });

    fastify.post<{ Params: FileParams, Body: AppendFileBody }>('/:id/append', { schema: appendFileSchema }, async (request) => {
        const user = request.user;
        if (!user) throw new Forbidden();
        const { id } = request.params;
        const { text } = request.body;
        return appendToFile(user.userId, id, text);
    });

}
