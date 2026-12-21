import { API_BASE } from './config.js';
import { clearToken, getToken } from './storage.js';
import type { FileMeta, Folder } from './types.js';

export class ApiError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

type RequestOptions = {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    auth?: boolean;
};

const readErrorMessage = async (response: Response): Promise<string> => {
    try {
        const data: unknown = await response.json();
        if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
            return data.error;
        }
    } catch {
        // JSON でない本文
    }
    return `リクエストに失敗しました (${response.status})`;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, auth = true } = options;

    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    if (auth) {
        const token = await getToken();
        if (!token) throw new ApiError(401, 'ログインしてください');
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
        method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

    if (response.status === 401) {
        // 期限切れのトークンを持ち続けないよう捨てる
        await clearToken();
    }

    if (!response.ok) throw new ApiError(response.status, await readErrorMessage(response));

    if (response.status === 204) return undefined as T;

    return (await response.json()) as T;
}

export const login = (email: string, password: string): Promise<{ token: string }> =>
    request('/auth/login', { method: 'POST', body: { email, password }, auth: false });

export const listFolders = (): Promise<Folder[]> => request('/folders');

export const listFiles = (): Promise<FileMeta[]> => request('/files');

export const createFolder = (name: string, parentId: string | null): Promise<Folder> =>
    request('/folders', { method: 'POST', body: { name, parentId } });

export const createFile = (name: string, folderId: string | null): Promise<FileMeta> =>
    request('/files', { method: 'POST', body: { name, folderId } });

// ファイル末尾にテキストを追記する
export const appendToFile = (id: string, text: string): Promise<FileMeta> =>
    request(`/files/${id}/append`, { method: 'POST', body: { text } });
