import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as foldersApi from '../api/folders';
import { filesKey } from './useFiles';
import type { Folder } from '../types/api';

export const foldersKey = ['folders'] as const;

export const useFolders = (enabled: boolean) =>
    useQuery<Folder[]>({
        queryKey: foldersKey,
        queryFn: foldersApi.listFolders,
        enabled,
    });

export const useCreateFolder = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ name, parentId }: { name: string; parentId: string | null }) =>
            foldersApi.createFolder(name, parentId),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: foldersKey }),
    });
};

export const useUpdateFolder = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: foldersApi.FolderInput }) =>
            foldersApi.updateFolder(id, data),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: foldersKey }),
    });
};

export const useDeleteFolder = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => foldersApi.deleteFolder(id),
        // フォルダを消すと中のファイルもカスケード削除されるので、ファイル一覧も取り直す
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: foldersKey });
            void queryClient.invalidateQueries({ queryKey: filesKey, exact: true });
        },
    });
};
