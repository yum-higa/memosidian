import { useMemo, useState } from 'react';
import {
    Alert,
    AppBar,
    Box,
    CircularProgress,
    IconButton,
    Stack,
    Toolbar,
    Tooltip,
    Typography,
} from '@mui/material';
import CreateNewFolderIcon from '@mui/icons-material/CreateNewFolder';
import LogoutIcon from '@mui/icons-material/Logout';
import NoteAddIcon from '@mui/icons-material/NoteAdd';
import { useAuth } from '../auth/useAuth';
import { useCreateFolder, useDeleteFolder, useFolders, useUpdateFolder } from '../hooks/useFolders';
import { useCreateFile, useDeleteFile, useFiles, useUpdateFile } from '../hooks/useFiles';
import { buildTree } from '../lib/tree';
import { FileTree } from './FileTree';
import { MarkdownEditor } from './MarkdownEditor';
import { ConfirmDialog, NameDialog } from './dialogs';

const SIDEBAR_WIDTH = 300;

// 開いているダイアログと、その対象をまとめて持つ
type DialogState =
    | { kind: 'createFolder'; parentId: string | null }
    | { kind: 'createFile'; folderId: string | null }
    | { kind: 'renameFolder'; id: string; currentName: string }
    | { kind: 'renameFile'; id: string; currentName: string }
    | { kind: 'deleteFolder'; id: string; currentName: string }
    | { kind: 'deleteFile'; id: string; currentName: string }
    | null;

export function WorkspacePage() {
    const { signOut } = useAuth();
    const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
    const [dialog, setDialog] = useState<DialogState>(null);
    // 展開中のフォルダ。作成後にその親を開くので FileTree ではなくここで持つ
    const [expanded, setExpanded] = useState<Set<string>>(new Set());

    const toggleFolder = (id: string) => {
        setExpanded((current) => {
            // Set を直接変えても React は差分に気づかないので、新しい Set を作って返す
            const next = new Set(current);
            if (!next.delete(id)) next.add(id);
            return next;
        });
    };

    // 作ったものが隠れたままにならないよう、作成先のフォルダを開く
    const expandFolder = (id: string | null) => {
        if (id === null) return;
        setExpanded((current) => new Set(current).add(id));
    };

    const folders = useFolders(true);
    const files = useFiles(true);

    const createFolder = useCreateFolder();
    const updateFolder = useUpdateFolder();
    const deleteFolder = useDeleteFolder();
    const createFile = useCreateFile();
    const updateFile = useUpdateFile();
    const deleteFile = useDeleteFile();

    const tree = useMemo(
        () => buildTree(folders.data ?? [], files.data ?? []),
        [folders.data, files.data],
    );

    // 選択中のファイルが消えた（削除された / 親フォルダごと消えた）なら選択を外す
    if (selectedFileId !== null && files.data && !files.data.some((file) => file.id === selectedFileId)) {
        setSelectedFileId(null);
    }

    const closeDialog = () => setDialog(null);

    const handleNameSubmit = (name: string) => {
        if (!dialog) return;
        switch (dialog.kind) {
            case 'createFolder':
                createFolder.mutate({ name, parentId: dialog.parentId });
                expandFolder(dialog.parentId);
                break;
            case 'createFile':
                createFile.mutate(
                    { name, folderId: dialog.folderId },
                    // 作ったファイルをそのまま開く
                    { onSuccess: (created) => setSelectedFileId(created.id) },
                );
                expandFolder(dialog.folderId);
                break;
            case 'renameFolder':
                updateFolder.mutate({ id: dialog.id, data: { name } });
                break;
            case 'renameFile':
                updateFile.mutate({ id: dialog.id, data: { name } });
                break;
            default:
                break;
        }
    };

    const handleDelete = () => {
        if (dialog?.kind === 'deleteFolder') deleteFolder.mutate(dialog.id);
        if (dialog?.kind === 'deleteFile') {
            // 先に選択を外してエディタを閉じる。開いたままだと削除済みファイルを取りに行って 404 になる
            if (selectedFileId === dialog.id) setSelectedFileId(null);
            deleteFile.mutate(dialog.id);
        }
    };

    const isNameDialog =
        dialog?.kind === 'createFolder' ||
        dialog?.kind === 'createFile' ||
        dialog?.kind === 'renameFolder' ||
        dialog?.kind === 'renameFile';
    const isRename = dialog?.kind === 'renameFolder' || dialog?.kind === 'renameFile';
    const isDeleteDialog = dialog?.kind === 'deleteFolder' || dialog?.kind === 'deleteFile';
    // 作成系の状態には currentName が無いので、'in' で絞ってから読む
    const targetName = dialog && 'currentName' in dialog ? dialog.currentName : '';

    const nameDialogTitle = () => {
        switch (dialog?.kind) {
            case 'createFolder':
                return 'フォルダを作成';
            case 'createFile':
                return 'ファイルを作成';
            default:
                return '名前を変更';
        }
    };

    const loading = folders.isPending || files.isPending;
    const loadError = folders.error ?? files.error;
    // ミューテーションは画面を壊さないので、失敗したらバーで知らせるだけにする
    const mutationError =
        createFolder.error ??
        updateFolder.error ??
        deleteFolder.error ??
        createFile.error ??
        updateFile.error ??
        deleteFile.error;

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
            <AppBar position="static" color="default" elevation={1}>
                <Toolbar variant="dense">
                    <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }}>
                        Memosidian
                    </Typography>
                    <Tooltip title="ログアウト">
                        <IconButton onClick={signOut} aria-label="ログアウト">
                            <LogoutIcon />
                        </IconButton>
                    </Tooltip>
                </Toolbar>
            </AppBar>

            {mutationError && (
                <Alert severity="error" sx={{ borderRadius: 0 }}>
                    操作に失敗しました: {mutationError.message}
                </Alert>
            )}

            <Box sx={{ display: 'flex', flexGrow: 1, minHeight: 0 }}>
                <Box
                    component="nav"
                    sx={{
                        width: SIDEBAR_WIDTH,
                        flexShrink: 0,
                        borderRight: 1,
                        borderColor: 'divider',
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    <Stack
                        direction="row"
                        sx={{ px: 2, py: 1, borderBottom: 1, borderColor: 'divider', alignItems: 'center' }}
                    >
                        <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
                            ファイル
                        </Typography>
                        <Tooltip title="ルートにファイルを作成">
                            <IconButton
                                size="small"
                                onClick={() => setDialog({ kind: 'createFile', folderId: null })}
                                aria-label="ファイルを作成"
                            >
                                <NoteAddIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="ルートにフォルダを作成">
                            <IconButton
                                size="small"
                                onClick={() => setDialog({ kind: 'createFolder', parentId: null })}
                                aria-label="フォルダを作成"
                            >
                                <CreateNewFolderIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </Stack>

                    <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
                        {loading && (
                            <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                                <CircularProgress size={24} />
                            </Box>
                        )}
                        {loadError && (
                            <Alert severity="error" sx={{ m: 1 }}>
                                読み込みに失敗しました: {loadError.message}
                            </Alert>
                        )}
                        {!loading && !loadError && (
                            <FileTree
                                tree={tree}
                                selectedFileId={selectedFileId}
                                onSelectFile={setSelectedFileId}
                                expanded={expanded}
                                onToggle={toggleFolder}
                                onCreateFolder={(parentId) => setDialog({ kind: 'createFolder', parentId })}
                                onCreateFile={(folderId) => setDialog({ kind: 'createFile', folderId })}
                                onRenameFolder={(folder) =>
                                    setDialog({ kind: 'renameFolder', id: folder.id, currentName: folder.name })
                                }
                                onDeleteFolder={(folder) =>
                                    setDialog({ kind: 'deleteFolder', id: folder.id, currentName: folder.name })
                                }
                                onRenameFile={(file) =>
                                    setDialog({ kind: 'renameFile', id: file.id, currentName: file.name })
                                }
                                onDeleteFile={(file) =>
                                    setDialog({ kind: 'deleteFile', id: file.id, currentName: file.name })
                                }
                            />
                        )}
                    </Box>
                </Box>

                <Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}>
                    {selectedFileId ? (
                        // key を付けてファイルごとにエディタを作り直し、下書きが混ざらないようにする
                        <MarkdownEditor key={selectedFileId} fileId={selectedFileId} />
                    ) : (
                        <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', p: 4 }}>
                            <Typography color="text.secondary">
                                左のツリーからファイルを選ぶか、新しく作成してください
                            </Typography>
                        </Box>
                    )}
                </Box>
            </Box>

            <NameDialog
                open={isNameDialog}
                title={nameDialogTitle()}
                label="名前"
                initialValue={isRename ? targetName : ''}
                submitLabel={isRename ? '変更' : '作成'}
                onSubmit={handleNameSubmit}
                onClose={closeDialog}
            />

            <ConfirmDialog
                open={isDeleteDialog}
                title={dialog?.kind === 'deleteFolder' ? 'フォルダを削除' : 'ファイルを削除'}
                message={
                    dialog?.kind === 'deleteFolder'
                        ? `「${targetName}」と、その中のフォルダ・ファイルをすべて削除します。元に戻せません。`
                        : `「${targetName}」を削除します。元に戻せません。`
                }
                onConfirm={handleDelete}
                onClose={closeDialog}
            />
        </Box>
    );
}
