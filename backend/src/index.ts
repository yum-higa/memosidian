import Fastify, { type FastifyError } from 'fastify'
import cors from '@fastify/cors'
import authRoutes from './routes/auth'
import { verifyToken } from './middleware/auth';
import folderRoutes from './routes/folder';
import fileRoutes from './routes/file';

const fastify = Fastify({logger: true});

// フロントエンド（Vite 開発サーバー）と拡張機能は別オリジンなので、許可するオリジンを明示する。
// 複数指定したい場合は CORS_ORIGIN をカンマ区切りにする
const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

fastify.register(cors, {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    // ブラウザは Authorization ヘッダーを付ける前に preflight で許可を確認する
    allowedHeaders: ['Content-Type', 'Authorization'],
});

fastify.setErrorHandler((error: FastifyError, request,reply) =>{
    if (error.validation) {
        return reply.status(400).send({ error: 'invalid request body' });
    }
    const statusCode = error.statusCode ?? 500;
    return reply.status(statusCode).send({ error: error.message });
})

// 認証不要なルート
fastify.register(authRoutes, { prefix: '/api/auth'});

//認証必要なルート
fastify.register(async (instance) => {
    instance.addHook('preHandler', verifyToken);
    await instance.register(folderRoutes, { prefix: '/folders' });
    await instance.register(fileRoutes, { prefix: '/files' });
}, { prefix: '/api' });

const start = async ()=> {
    try{
        await fastify.listen({ port: 3000, host: '0.0.0.0' })
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
}

start();