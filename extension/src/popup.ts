import * as api from './api.js';
import { ApiError } from './api.js';
import { buildTree, type FolderNode, type Tree } from './tree.js';
import { clearSelection, clearToken, getSelection, getToken, saveToken } from './storage.js';
import type { FileMeta, Folder, Selection } from './types.js';

const $ = <T extends HTMLElement>(id: string): T => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`#${id} が見つかりません`);
    return element as T;
};

const el = {
    logout: $<HTMLButtonElement>('logout'),
    loginView: $<HTMLElement>('login-view'),
    loginForm: $<HTMLFormElement>('login-form'),
    email: $<HTMLInputElement>('email'),
    password: $<HTMLInputElement>('password'),
    loginError: $<HTMLElement>('login-error'),
    loginSubmit: $<HTMLButtonElement>('login-submit'),
    mainView: $<HTMLElement>('main-view'),
    preview: $<HTMLElement>('selection-preview'),
    includeSource: $<HTMLInputElement>('include-source'),
    newFolder: $<HTMLButtonElement>('new-folder'),
    newFile: $<HTMLButtonElement>('new-file'),
    createTarget: $<HTMLElement>('create-target'),
    createForm: $<HTMLFormElement>('create-form'),
    createName: $<HTMLInputElement>('create-name'),
    createCancel: $<HTMLButtonElement>('create-cancel'),
    createError: $<HTMLElement>('create-error'),
    tree: $<HTMLElement>('tree'),
    saveError: $<HTMLElement>('save-error'),
    save: $<HTMLButtonElement>('save'),
    toast: $<HTMLElement>('toast'),
};

type State = {
    selection: Selection | null;
    folders: Folder[];
    files: FileMeta[];
    // 追記先のファイル
    selectedFileId: string | null;
    // 作成先のフォルダ（null ならルート）
    activeFolderId: string | null;
    expanded: Set<string>;
    creating: 'folder' | 'file' | null;
    saving: boolean;
};

const state: State = {
    selection: null,
    folders: [],
    files: [],
    selectedFileId: null,
    activeFolderId: null,
    expanded: new Set(),
    creating: null,
    saving: false,
};

const show = (element: HTMLElement, visible: boolean) => {
    element.hidden = !visible;
};

const setError = (element: HTMLElement, message: string | null) => {
    element.textContent = message ?? '';
    show(element, message !== null);
};

let toastTimer: number | undefined;
const toast = (message: string, kind: 'success' | 'error' = 'success') => {
    el.toast.textContent = message;
    el.toast.classList.toggle('error', kind === 'error');
    show(el.toast, true);
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => show(el.toast, false), 2600);
};

const messageFor = (error: unknown): string => {
    if (error instanceof ApiError) {
        if (error.status === 401) return 'ログインの有効期限が切れました。もう一度ログインしてください';
        if (error.status === 404) return '対象が見つかりませんでした';
        if (error.status === 400) return '入力内容を確認してください';
        return error.message;
    }
    return '通信に失敗しました。バックエンドが起動しているか確認してください';
};

// ---- 描画 ----

const renderSelection = () => {
    if (state.selection) {
        el.preview.textContent = state.selection.text;
        el.preview.classList.remove('empty');
    } else {
        el.preview.textContent =
            'テキストが選択されていません。ページ上で文字を選択し、右クリックから「Memosidian に追記」を選んでください。';
        el.preview.classList.add('empty');
    }
    show(el.includeSource.parentElement ?? el.includeSource, state.selection !== null);
};

const folderName = (id: string | null): string =>
    id === null ? 'ルート' : (state.folders.find((folder) => folder.id === id)?.name ?? 'ルート');

const renderCreateTarget = () => {
    el.createTarget.textContent = `作成先: ${folderName(state.activeFolderId)}`;
};

const makeRow = (depth: number): HTMLButtonElement => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'row';
    row.style.paddingLeft = `${6 + depth * 14}px`;
    return row;
};

const renderFileRow = (file: FileMeta, depth: number): HTMLElement => {
    const row = makeRow(depth);
    row.setAttribute('aria-current', String(file.id === state.selectedFileId));
    row.innerHTML = '<span class="twisty"></span><span>📄</span>';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = file.name;
    row.appendChild(name);
    row.addEventListener('click', () => {
        state.selectedFileId = file.id;
        // 追記先を選んだら、その親を作成先にもしておく
        state.activeFolderId = file.folderId;
        render();
    });
    return row;
};

const renderFolderNode = (node: FolderNode, depth: number): HTMLElement => {
    const wrapper = document.createElement('div');
    const isOpen = state.expanded.has(node.folder.id);

    const row = makeRow(depth);
    row.setAttribute('aria-pressed', String(node.folder.id === state.activeFolderId));
    row.setAttribute('aria-expanded', String(isOpen));
    row.setAttribute('aria-label', node.folder.name);
    row.innerHTML = `<span class="twisty">${isOpen ? '▾' : '▸'}</span><span>📁</span>`;
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = node.folder.name;
    row.appendChild(name);
    row.addEventListener('click', () => {
        // 開閉と「作成先の指定」を兼ねる
        if (state.expanded.has(node.folder.id)) state.expanded.delete(node.folder.id);
        else state.expanded.add(node.folder.id);
        state.activeFolderId = node.folder.id;
        render();
    });
    wrapper.appendChild(row);

    if (isOpen) {
        const children = document.createElement('div');
        children.className = 'children';
        node.folders.forEach((child) => children.appendChild(renderFolderNode(child, depth + 1)));
        node.files.forEach((file) => children.appendChild(renderFileRow(file, depth + 1)));
        if (node.folders.length === 0 && node.files.length === 0) {
            const note = document.createElement('div');
            note.className = 'empty-note';
            note.style.paddingLeft = `${6 + (depth + 1) * 14}px`;
            note.textContent = '（空）';
            children.appendChild(note);
        }
        wrapper.appendChild(children);
    }

    return wrapper;
};

const renderTree = (tree: Tree) => {
    el.tree.textContent = '';

    if (tree.folders.length === 0 && tree.files.length === 0) {
        const note = document.createElement('div');
        note.className = 'empty-note';
        note.textContent = 'フォルダもファイルもありません。上のボタンから作成してください。';
        el.tree.appendChild(note);
        return;
    }

    tree.folders.forEach((node) => el.tree.appendChild(renderFolderNode(node, 0)));
    tree.files.forEach((file) => el.tree.appendChild(renderFileRow(file, 0)));
};

const render = () => {
    renderSelection();
    renderCreateTarget();
    renderTree(buildTree(state.folders, state.files));

    show(el.createForm, state.creating !== null);
    el.createName.placeholder = state.creating === 'folder' ? 'フォルダ名' : 'ファイル名（例: notes.md）';

    // 要件どおり、テキスト未選択または追記先未選択では保存できない
    el.save.disabled = state.selection === null || state.selectedFileId === null || state.saving;
    el.save.textContent = state.saving ? '追記中…' : '追記する';
};

// ---- 画面の切り替え ----

const showLoggedOut = () => {
    show(el.loginView, true);
    show(el.mainView, false);
    show(el.logout, false);
};

const loadWorkspace = async () => {
    show(el.loginView, false);
    show(el.mainView, true);
    show(el.logout, true);
    try {
        const [folders, files] = await Promise.all([api.listFolders(), api.listFiles()]);
        state.folders = folders;
        state.files = files;
        setError(el.saveError, null);
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
            showLoggedOut();
            setError(el.loginError, messageFor(error));
            return;
        }
        setError(el.saveError, messageFor(error));
    }
    render();
};

// ---- イベント ----

el.loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setError(el.loginError, null);
    el.loginSubmit.disabled = true;
    try {
        const { token } = await api.login(el.email.value.trim(), el.password.value);
        await saveToken(token);
        el.password.value = '';
        await loadWorkspace();
    } catch (error) {
        setError(
            el.loginError,
            error instanceof ApiError && error.status === 401
                ? 'メールアドレスまたはパスワードが違います'
                : messageFor(error),
        );
    } finally {
        el.loginSubmit.disabled = false;
    }
});

el.logout.addEventListener('click', async () => {
    await clearToken();
    state.folders = [];
    state.files = [];
    state.selectedFileId = null;
    showLoggedOut();
});

const startCreate = (kind: 'folder' | 'file') => {
    state.creating = kind;
    setError(el.createError, null);
    el.createName.value = '';
    render();
    el.createName.focus();
};

el.newFolder.addEventListener('click', () => startCreate('folder'));
el.newFile.addEventListener('click', () => startCreate('file'));

el.createCancel.addEventListener('click', () => {
    state.creating = null;
    setError(el.createError, null);
    render();
});

// 同名があるかを送信前に確認する。
// バックエンドに一意制約が無いため、重複はクライアント側で防いでいる
const hasSameName = (kind: 'folder' | 'file', name: string): boolean =>
    kind === 'folder'
        ? state.folders.some(
              (folder) => folder.parentId === state.activeFolderId && folder.name === name,
          )
        : state.files.some((file) => file.folderId === state.activeFolderId && file.name === name);

el.createForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const kind = state.creating;
    if (!kind) return;

    const name = el.createName.value.trim();
    if (name.length === 0) {
        setError(el.createError, '名前を入力してください');
        return;
    }
    if (name.length > 255) {
        setError(el.createError, '255文字以内で入力してください');
        return;
    }
    if (hasSameName(kind, name)) {
        setError(el.createError, `${folderName(state.activeFolderId)} に同じ名前が既にあります`);
        return;
    }

    try {
        if (kind === 'folder') {
            const folder = await api.createFolder(name, state.activeFolderId);
            state.folders = [...state.folders, folder];
            // 作ったフォルダを開いて、続けて中に作れるようにする
            if (folder.parentId !== null) state.expanded.add(folder.parentId);
            state.expanded.add(folder.id);
            state.activeFolderId = folder.id;
        } else {
            const file = await api.createFile(name, state.activeFolderId);
            state.files = [...state.files, file];
            if (file.folderId !== null) state.expanded.add(file.folderId);
            // 作ったファイルをそのまま追記先にする
            state.selectedFileId = file.id;
        }
        state.creating = null;
        setError(el.createError, null);
        render();
    } catch (error) {
        setError(el.createError, messageFor(error));
    }
});

// 追記する本文を組み立てる。既存の内容と地続きにならないよう必ず空行を挟む
const buildAppendText = (selection: Selection, includeSource: boolean): string => {
    const body = selection.text.trim();
    if (!includeSource) return `\n\n${body}\n`;
    const label = selection.title.trim() || selection.url;
    return `\n\n${body}\n\n> 出典: [${label}](${selection.url})\n`;
};

el.save.addEventListener('click', async () => {
    const { selection, selectedFileId } = state;
    if (!selection || !selectedFileId) return;

    state.saving = true;
    setError(el.saveError, null);
    render();

    try {
        await api.appendToFile(selectedFileId, buildAppendText(selection, el.includeSource.checked));
        const target = state.files.find((file) => file.id === selectedFileId);
        toast(`${target?.name ?? 'ファイル'} に追記しました`);
        // 同じテキストを二重に追記しないよう、保存できたら選択を手放す
        await clearSelection();
        state.selection = null;
    } catch (error) {
        const message = messageFor(error);
        setError(el.saveError, message);
        toast(message, 'error');
    } finally {
        state.saving = false;
        render();
    }
});

// ---- 起動 ----

const init = async () => {
    state.selection = await getSelection();
    render();

    if (await getToken()) await loadWorkspace();
    else showLoggedOut();
};

void init();
