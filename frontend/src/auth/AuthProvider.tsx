import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AuthContext, type AuthContextValue } from './context';
import { UNAUTHORIZED_EVENT, clearToken, getToken, saveToken } from './token';

export function AuthProvider({ children }: { children: ReactNode }) {
    // リロードしてもログイン状態を保つため、初期値は localStorage から読む
    const [token, setToken] = useState<string | null>(() => getToken());
    const queryClient = useQueryClient();

    const signIn = useCallback(
        (newToken: string) => {
            saveToken(newToken);
            setToken(newToken);
        },
        [],
    );

    const signOut = useCallback(() => {
        clearToken();
        setToken(null);
        // 前のユーザーのフォルダ / ファイルがキャッシュに残らないようにする
        queryClient.clear();
    }, [queryClient]);

    // api/client.ts が 401 を受け取ったときに飛ばすイベントを拾ってログイン画面に戻す
    useEffect(() => {
        window.addEventListener(UNAUTHORIZED_EVENT, signOut);
        return () => window.removeEventListener(UNAUTHORIZED_EVENT, signOut);
    }, [signOut]);

    const value = useMemo<AuthContextValue>(() => ({ token, signIn, signOut }), [token, signIn, signOut]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
