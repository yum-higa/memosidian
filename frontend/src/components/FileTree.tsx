import { useState, type MouseEvent, type ReactNode } from 'react';
import {
    Box,
    Collapse,
    IconButton,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Menu,
    MenuItem,
    Typography,
} from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DriveFileRenameOutlineIcon from '@mui/icons-material/DriveFileRenameOutline';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import NoteAddIcon from '@mui/icons-material/NoteAdd';
import CreateNewFolderIcon from '@mui/icons-material/CreateNewFolder';
import type { FileMeta, Folder } from '../types/api';
import type { FolderNode, Tree } from '../lib/tree';

export type TreeActions = {
    onCreateFolder: (parentId: string | null) => void;
    onCreateFile: (folderId: string | null) => void;
    onRenameFolder: (folder: Folder) => void;
    onDeleteFolder: (folder: Folder) => void;
    onRenameFile: (file: FileMeta) => void;
    onDeleteFile: (file: FileMeta) => void;
};

type MenuAction = {
    label: string;
    icon: ReactNode;
    onClick: () => void;
};

// 行の「…」ボタン。開いた状態は行ごとに持たせたいのでコンポーネントに切り出している。
// label に対象名を含めるのは、どの行も「操作」だと読み上げで区別できないため
function RowMenu({ label, actions }: { label: string; actions: MenuAction[] }) {
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

    const open = (event: MouseEvent<HTMLElement>) => {
        // 親の ListItemButton の onClick（選択・開閉）が走らないように止める
        event.stopPropagation();
        setAnchorEl(event.currentTarget);
    };

    return (
        <>
            <IconButton size="small" onClick={open} aria-label={`${label} の操作`}>
                <MoreVertIcon fontSize="small" />
            </IconButton>
            <Menu
                anchorEl={anchorEl}
                open={anchorEl !== null}
                onClose={() => setAnchorEl(null)}
                // Menu はポータルに描画されるが React ツリー上は行の内側なので、
                // 止めないとメニュー選択や背景クリックが行の onClick（開閉・選択）まで伝わる
                onClick={(event) => event.stopPropagation()}
            >
                {actions.map((action) => (
                    <MenuItem
                        key={action.label}
                        onClick={() => {
                            setAnchorEl(null);
                            action.onClick();
                        }}
                    >
                        <ListItemIcon>{action.icon}</ListItemIcon>
                        <ListItemText>{action.label}</ListItemText>
                    </MenuItem>
                ))}
            </Menu>
        </>
    );
}

const rowSx = (depth: number) => ({ pl: 1 + depth * 2, pr: 0.5, py: 0.25 });

type FileRowProps = Pick<TreeActions, 'onRenameFile' | 'onDeleteFile'> & {
    file: FileMeta;
    depth: number;
    selected: boolean;
    onSelectFile: (id: string) => void;
};

function FileRow({ file, depth, selected, onSelectFile, onRenameFile, onDeleteFile }: FileRowProps) {
    return (
        <ListItemButton
            selected={selected}
            onClick={() => onSelectFile(file.id)}
            sx={rowSx(depth)}
            // 明示しないと入れ子の「…」ボタンのラベルまで読み上げ名に混ざる
            aria-label={file.name}
            aria-current={selected ? 'true' : undefined}
        >
            <ListItemIcon sx={{ minWidth: 32 }}>
                <DescriptionOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={file.name} slotProps={{ primary: { noWrap: true } }} />
            <RowMenu
                label={file.name}
                actions={[
                    {
                        label: '名前を変更',
                        icon: <DriveFileRenameOutlineIcon fontSize="small" />,
                        onClick: () => onRenameFile(file),
                    },
                    {
                        label: '削除',
                        icon: <DeleteOutlinedIcon fontSize="small" />,
                        onClick: () => onDeleteFile(file),
                    },
                ]}
            />
        </ListItemButton>
    );
}

type FolderRowProps = TreeActions & {
    node: FolderNode;
    depth: number;
    expanded: Set<string>;
    onToggle: (id: string) => void;
    selectedFileId: string | null;
    onSelectFile: (id: string) => void;
};

function FolderRow(props: FolderRowProps) {
    const { node, depth, expanded, onToggle, selectedFileId, onSelectFile } = props;
    const isOpen = expanded.has(node.folder.id);

    return (
        <>
            <ListItemButton
                onClick={() => onToggle(node.folder.id)}
                sx={rowSx(depth)}
                aria-label={node.folder.name}
                aria-expanded={isOpen}
            >
                <ListItemIcon sx={{ minWidth: 24 }}>
                    {isOpen ? <ExpandMoreIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}
                </ListItemIcon>
                <ListItemIcon sx={{ minWidth: 32 }}>
                    <FolderOutlinedIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary={node.folder.name} slotProps={{ primary: { noWrap: true } }} />
                <RowMenu
                    label={node.folder.name}
                    actions={[
                        {
                            label: 'ファイルを追加',
                            icon: <NoteAddIcon fontSize="small" />,
                            onClick: () => props.onCreateFile(node.folder.id),
                        },
                        {
                            label: 'フォルダを追加',
                            icon: <CreateNewFolderIcon fontSize="small" />,
                            onClick: () => props.onCreateFolder(node.folder.id),
                        },
                        {
                            label: '名前を変更',
                            icon: <DriveFileRenameOutlineIcon fontSize="small" />,
                            onClick: () => props.onRenameFolder(node.folder),
                        },
                        {
                            label: '削除',
                            icon: <DeleteOutlinedIcon fontSize="small" />,
                            onClick: () => props.onDeleteFolder(node.folder),
                        },
                    ]}
                />
            </ListItemButton>

            <Collapse in={isOpen} timeout="auto" unmountOnExit>
                <List disablePadding>
                    {node.folders.map((child) => (
                        <FolderRow key={child.folder.id} {...props} node={child} depth={depth + 1} />
                    ))}
                    {node.files.map((file) => (
                        <FileRow
                            key={file.id}
                            file={file}
                            depth={depth + 1}
                            selected={file.id === selectedFileId}
                            onSelectFile={onSelectFile}
                            onRenameFile={props.onRenameFile}
                            onDeleteFile={props.onDeleteFile}
                        />
                    ))}
                    {node.folders.length === 0 && node.files.length === 0 && (
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', pl: 1 + (depth + 1) * 2, py: 0.5 }}
                        >
                            （空）
                        </Typography>
                    )}
                </List>
            </Collapse>
        </>
    );
}

type FileTreeProps = TreeActions & {
    tree: Tree;
    selectedFileId: string | null;
    onSelectFile: (id: string) => void;
    // 開閉状態は「フォルダ内に作成したら開く」を実現するため WorkspacePage が持つ
    expanded: Set<string>;
    onToggle: (id: string) => void;
};

export function FileTree({
    tree,
    selectedFileId,
    onSelectFile,
    expanded,
    onToggle,
    ...actions
}: FileTreeProps) {
    if (tree.folders.length === 0 && tree.files.length === 0) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography variant="body2" color="text.secondary">
                    まだフォルダもファイルもありません。上のボタンから作成してください。
                </Typography>
            </Box>
        );
    }

    return (
        <List disablePadding>
            {tree.folders.map((node) => (
                <FolderRow
                    key={node.folder.id}
                    {...actions}
                    node={node}
                    depth={0}
                    expanded={expanded}
                    onToggle={onToggle}
                    selectedFileId={selectedFileId}
                    onSelectFile={onSelectFile}
                />
            ))}
            {tree.files.map((file) => (
                <FileRow
                    key={file.id}
                    file={file}
                    depth={0}
                    selected={file.id === selectedFileId}
                    onSelectFile={onSelectFile}
                    onRenameFile={actions.onRenameFile}
                    onDeleteFile={actions.onDeleteFile}
                />
            ))}
        </List>
    );
}
