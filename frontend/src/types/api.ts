// バックエンドのレスポンススキーマに対応する型。
// backend/src/schemas/ を変えたらこちらも直すこと

export type Folder = {
    id: string;
    name: string;
    parentId: string | null;
    userId: string;
    createdAt: string;
    updatedAt: string;
};

// 一覧（GET /api/files）は content を含まない
export type FileMeta = {
    id: string;
    name: string;
    folderId: string | null;
    userId: string;
    createdAt: string;
    updatedAt: string;
};

// 個別取得（GET /api/files/:id）は content を含む
export type FileDetail = FileMeta & {
    content: string;
};

export type AuthResponse = {
    token: string;
};
