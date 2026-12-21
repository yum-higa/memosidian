import type { Selection } from './types.js';

const TOKEN_KEY = 'token';
const SELECTION_KEY = 'selection';

// トークンはブラウザを閉じても残す
export const getToken = async (): Promise<string | null> => {
    const stored = await chrome.storage.local.get(TOKEN_KEY);
    const token: unknown = stored[TOKEN_KEY];
    return typeof token === 'string' ? token : null;
};

export const saveToken = (token: string): Promise<void> =>
    chrome.storage.local.set({ [TOKEN_KEY]: token });

export const clearToken = (): Promise<void> => chrome.storage.local.remove(TOKEN_KEY);

// 選択テキストは一時的なものなので session（ブラウザを閉じると消える）に置く
export const saveSelection = (selection: Selection): Promise<void> =>
    chrome.storage.session.set({ [SELECTION_KEY]: selection });

export const getSelection = async (): Promise<Selection | null> => {
    const stored = await chrome.storage.session.get(SELECTION_KEY);
    return (stored[SELECTION_KEY] as Selection | undefined) ?? null;
};

export const clearSelection = (): Promise<void> => chrome.storage.session.remove(SELECTION_KEY);
