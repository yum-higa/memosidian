import type { FileDetail, FileMeta } from '../types/api';
import { request } from './client';

export type FileInput = {
    name?: string;
    content?: string;
    folderId?: string | null;
};

// folderId を省略すると全ファイル、null を渡すとフォルダ未所属のファイルだけが返る。
// クエリ文字列は string しか運べないので、null は空文字にしてバックエンド側で null に戻している
export const listFiles = (folderId?: string | null): Promise<FileMeta[]> =>
    request('/files', {
        query: folderId === undefined ? undefined : { folderId: folderId ?? '' },
    });

export const getFile = (id: string): Promise<FileDetail> => request(`/files/${id}`);

export const createFile = (name: string, folderId: string | null): Promise<FileDetail> =>
    request('/files', { method: 'POST', body: { name, folderId } });

export const updateFile = (id: string, data: FileInput): Promise<FileDetail> =>
    request(`/files/${id}`, { method: 'PATCH', body: data });

export const deleteFile = (id: string): Promise<void> =>
    request(`/files/${id}`, { method: 'DELETE' });
