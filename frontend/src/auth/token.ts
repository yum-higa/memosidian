// トークンの置き場所。React の外（api/client.ts）からも読む必要があるのでモジュールに切り出している
const STORAGE_KEY = 'memosidian.token';

// 401 を受け取ったことを AuthProvider に伝えるためのイベント名
export const UNAUTHORIZED_EVENT = 'memosidian:unauthorized';

export const getToken = (): string | null => localStorage.getItem(STORAGE_KEY);

export const saveToken = (token: string): void => localStorage.setItem(STORAGE_KEY, token);

export const clearToken = (): void => localStorage.removeItem(STORAGE_KEY);
