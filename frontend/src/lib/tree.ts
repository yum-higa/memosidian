import type { FileMeta, Folder } from '../types/api';

export type FolderNode = {
    folder: Folder;
    folders: FolderNode[];
    files: FileMeta[];
};

export type Tree = {
    // ルート直下（parentId が null）のフォルダ
    folders: FolderNode[];
    // どのフォルダにも属さない（folderId が null）ファイル
    files: FileMeta[];
};

const byName = (a: string, b: string) => a.localeCompare(b, 'ja');

const sortNode = (node: FolderNode): void => {
    node.folders.sort((a, b) => byName(a.folder.name, b.folder.name));
    node.files.sort((a, b) => byName(a.name, b.name));
    node.folders.forEach(sortNode);
};

// API はフラットな配列を返すので、parentId / folderId を辿って入れ子に組み直す
export const buildTree = (folders: Folder[], files: FileMeta[]): Tree => {
    const nodes = new Map<string, FolderNode>(
        folders.map((folder) => [folder.id, { folder, folders: [], files: [] }]),
    );

    const tree: Tree = { folders: [], files: [] };

    for (const folder of folders) {
        const node = nodes.get(folder.id);
        if (!node) continue;
        // 親が見つからない場合はルート扱いにして、画面から消えてしまうのを防ぐ
        const parent = folder.parentId === null ? undefined : nodes.get(folder.parentId);
        (parent ? parent.folders : tree.folders).push(node);
    }

    for (const file of files) {
        const parent = file.folderId === null ? undefined : nodes.get(file.folderId);
        (parent ? parent.files : tree.files).push(file);
    }

    tree.folders.sort((a, b) => byName(a.folder.name, b.folder.name));
    tree.files.sort((a, b) => byName(a.name, b.name));
    tree.folders.forEach(sortNode);

    return tree;
};
