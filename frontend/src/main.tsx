import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import App from './App.tsx';
import { AuthProvider } from './auth/AuthProvider.tsx';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // 401 は api/client.ts がログアウト処理をするのでリトライしない。
            // 404 / 403 も再試行しても結果が変わらない
            retry: (failureCount, error) => {
                const status = (error as { status?: number }).status;
                if (status !== undefined && status < 500) return false;
                return failureCount < 2;
            },
            // 拡張機能から追記されたぶんを拾うため、ウィンドウに戻ったら必ず取り直す
            staleTime: 0,
            refetchOnWindowFocus: 'always',
        },
    },
});

// AuthProvider はログアウト時に queryClient.clear() を呼ぶので Provider の内側に置く
createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <App />
            </AuthProvider>
        </QueryClientProvider>
    </StrictMode>,
);
