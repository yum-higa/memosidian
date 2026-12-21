// バックエンドのレスポンス型。backend/src/schemas/ を変えたらこちらも直すこと
export type Folder = {
    id: string;
    name: string;
    parentId: string | null;
};

export type FileMeta = {
    id: string;
    name: string;
    folderId: string | null;
};

// 右クリック時に取り込んだ選択テキストと、その出典
export type Selection = {
    text: string;
    url: string;
    title: string;
    capturedAt: number;
};
