import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as filesApi from '../api/files';
import type { FileDetail, FileMeta } from '../types/api';

// 一覧は ['files']、個別は ['files', id]。前方一致で個別まで巻き込まないよう
// 一覧の invalidate には exact: true を付ける
// 拡張機能からの追記を拾うための取り直し間隔。
// ウィンドウが隠れている間は TanStack Query が自動で止める
const SYNC_INTERVAL_MS = 10_000;

export const filesKey = ['files'] as const;
export const fileKey = (id: string) => ['files', id] as const;

// ツリー表示用に全ファイルのメタ情報を取る（content は含まれない）
export const useFiles = (enabled: boolean) =>
    useQuery<FileMeta[]>({
        queryKey: filesKey,
        queryFn: () => filesApi.listFiles(),
        enabled,
        refetchInterval: SYNC_INTERVAL_MS,
    });

export const useFile = (id: string | null) =>
    useQuery<FileDetail>({
        queryKey: fileKey(id ?? ''),
        queryFn: () => {
            // enabled で弾いているので null では呼ばれない
            if (!id) throw new Error('file id is required');
            return filesApi.getFile(id);
        },
        enabled: id !== null,
        refetchInterval: SYNC_INTERVAL_MS,
    });

export const useCreateFile = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ name, folderId }: { name: string; folderId: string | null }) =>
            filesApi.createFile(name, folderId),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: filesKey, exact: true }),
    });
};

export const useUpdateFile = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: filesApi.FileInput }) =>
            filesApi.updateFile(id, data),
        onSuccess: (updated) => {
            // 保存結果をそのまま個別キャッシュに入れておけば、再取得を待たずに表示が揃う
            queryClient.setQueryData(fileKey(updated.id), updated);
            void queryClient.invalidateQueries({ queryKey: filesKey, exact: true });
        },
    });
};

export const useDeleteFile = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => filesApi.deleteFile(id),
        onSuccess: (_result, id) => {
            queryClient.removeQueries({ queryKey: fileKey(id) });
            void queryClient.invalidateQueries({ queryKey: filesKey, exact: true });
        },
    });
};
