import type { Folder } from '../types/api';
import { request } from './client';

export type FolderInput = {
    name?: string;
    parentId?: string | null;
};

export const listFolders = (): Promise<Folder[]> => request('/folders');

export const createFolder = (name: string, parentId: string | null): Promise<Folder> =>
    request('/folders', { method: 'POST', body: { name, parentId } });

export const updateFolder = (id: string, data: FolderInput): Promise<Folder> =>
    request(`/folders/${id}`, { method: 'PATCH', body: data });

export const deleteFolder = (id: string): Promise<void> =>
    request(`/folders/${id}`, { method: 'DELETE' });
