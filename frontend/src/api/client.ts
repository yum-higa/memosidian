import { UNAUTHORIZED_EVENT, clearToken, getToken } from '../auth/token';

const API_BASE: string = import.meta.env.VITE_API_BASE ?? 'http://localhost:3000/api';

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
    query?: Record<string, string>;
};

// バックエンドのエラーハンドラは { error: string } を返す。JSON で無いケースもあるので握りつぶす
const readErrorMessage = async (response: Response): Promise<string> => {
    try {
        const data: unknown = await response.json();
        if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
            return data.error;
        }
    } catch {
        // プロキシが返す HTML など、JSON でない本文
    }
    return `リクエストに失敗しました (${response.status})`;
};

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, query } = options;

    // API_BASE が '/api' のような相対パスでも組み立てられるよう第2引数に origin を渡す
    const url = new URL(`${API_BASE}${path}`, window.location.origin);
    if (query) {
        for (const [key, value] of Object.entries(query)) {
            url.searchParams.set(key, value);
        }
    }

    const token = getToken();
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (response.status === 401) {
        // トークンが無効か期限切れ。保持している分を捨てて再ログインさせる
        clearToken();
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }

    if (!response.ok) {
        throw new ApiError(response.status, await readErrorMessage(response));
    }

    // 204 No Content は本文が無いので json() を呼べない
    if (response.status === 204) return undefined as T;

    return (await response.json()) as T;
}
