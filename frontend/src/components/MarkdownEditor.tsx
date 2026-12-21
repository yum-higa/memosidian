import { useEffect, useState, type ChangeEvent } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Stack,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useFile, useUpdateFile } from '../hooks/useFiles';

type ViewMode = 'edit' | 'split' | 'preview';

// 入力が止まってから自動保存するまでの待ち時間
const AUTOSAVE_DELAY_MS = 800;

// プレビュー側は MUI のテーマ外で描画されるので、最低限の見出し・コード・表の体裁を当てる
const previewSx = {
    px: 2,
    py: 1,
    overflow: 'auto',
    height: '100%',
    wordBreak: 'break-word',
    '& > :first-of-type': { mt: 0 },
    '& h1, & h2, & h3, & h4': { mt: 3, mb: 1, lineHeight: 1.3 },
    '& h1': { fontSize: '1.8rem' },
    '& h2': { fontSize: '1.5rem' },
    '& h3': { fontSize: '1.25rem' },
    '& p, & li': { lineHeight: 1.8 },
    '& code': {
        bgcolor: 'action.hover',
        px: 0.5,
        py: 0.25,
        borderRadius: 0.5,
        fontSize: '0.9em',
    },
    '& pre': {
        bgcolor: 'action.hover',
        p: 1.5,
        borderRadius: 1,
        overflow: 'auto',
        '& code': { bgcolor: 'transparent', p: 0 },
    },
    '& blockquote': {
        borderLeft: 4,
        borderColor: 'divider',
        color: 'text.secondary',
        m: 0,
        pl: 2,
    },
    '& table': { borderCollapse: 'collapse' },
    '& th, & td': { border: 1, borderColor: 'divider', px: 1, py: 0.5 },
    '& img': { maxWidth: '100%' },
} as const;

export function MarkdownEditor({ fileId }: { fileId: string }) {
    const { data: file, isPending, isError, error } = useFile(fileId);
    const updateFile = useUpdateFile();

    const [draft, setDraft] = useState('');
    // 直近にサーバーから取り込んだ内容。これと draft を比べて「自分が編集したか」を判定する
    const [synced, setSynced] = useState<{ id: string; content: string } | null>(null);
    const [mode, setMode] = useState<ViewMode>('split');

    // レンダー中に state を直す React 公式のパターン。
    // useEffect だと切り替え直後に一瞬前のファイルが見えてしまう
    if (file) {
        if (synced === null || synced.id !== file.id) {
            // 読み込み完了、または別ファイルに切り替えた
            setSynced({ id: file.id, content: file.content });
            setDraft(file.content);
        } else if (synced.content !== file.content) {
            // サーバー側で内容が変わった（拡張機能からの追記など）。
            // 自分が編集中なら上書きせず、手付かずのときだけ取り込む
            const hasLocalEdits = draft !== synced.content;
            setSynced({ id: file.id, content: file.content });
            if (!hasLocalEdits) setDraft(file.content);
        }
    }

    const dirty = file !== undefined && draft !== file.content;

    const save = () => {
        if (!dirty || updateFile.isPending) return;
        updateFile.mutate({ id: fileId, data: { content: draft } });
    };

    // 入力が止まったら自動保存する。保存中なら isPending が false に戻ったタイミングで再度走る
    useEffect(() => {
        if (!dirty || updateFile.isPending) return;
        const timer = setTimeout(save, AUTOSAVE_DELAY_MS);
        return () => clearTimeout(timer);
    });

    // Cmd/Ctrl + S で即保存
    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 's') {
                event.preventDefault();
                save();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    });

    // 未保存のまま閉じようとしたらブラウザに確認させる
    useEffect(() => {
        if (!dirty) return;
        const handler = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [dirty]);

    if (isPending) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (isError) {
        return (
            <Alert severity="error" sx={{ m: 2 }}>
                ファイルを読み込めませんでした: {error.message}
            </Alert>
        );
    }

    const editor = (
        <Box
            component="textarea"
            value={draft}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setDraft(event.target.value)}
            // ツリーの行をクリックすると blur → click の順に起きるので、
            // ここで保存しておけばファイル切り替えで編集が消えない
            onBlur={save}
            placeholder={'# 見出し\n\nマークダウンで書けます'}
            spellCheck={false}
            sx={{
                width: '100%',
                height: '100%',
                resize: 'none',
                p: 1.5,
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: 'transparent',
                color: 'text.primary',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: '0.95rem',
                lineHeight: 1.7,
                '&:focus': { outline: 'none', borderColor: 'primary.main' },
            }}
        />
    );

    const preview = (
        <Box sx={previewSx}>
            {draft.trim().length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                    プレビューするものがありません
                </Typography>
            ) : (
                <Markdown remarkPlugins={[remarkGfm]}>{draft}</Markdown>
            )}
        </Box>
    );

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <Stack
                direction="row"
                spacing={1}
                sx={{ px: 2, py: 1, borderBottom: 1, borderColor: 'divider', alignItems: 'center' }}
            >
                <Typography variant="subtitle1" noWrap sx={{ flexGrow: 1 }}>
                    {file.name}
                    {updateFile.isPending ? (
                        <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                            保存中…
                        </Typography>
                    ) : (
                        dirty && (
                            <Typography component="span" variant="caption" color="warning.main" sx={{ ml: 1 }}>
                                未保存
                            </Typography>
                        )
                    )}
                </Typography>

                <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={mode}
                    onChange={(_event, next: ViewMode | null) => {
                        // 選択中のボタンをもう一度押すと null が来る。その場合は変えない
                        if (next) setMode(next);
                    }}
                >
                    <ToggleButton value="edit">編集</ToggleButton>
                    <ToggleButton value="split">分割</ToggleButton>
                    <ToggleButton value="preview">プレビュー</ToggleButton>
                </ToggleButtonGroup>

                <Button
                    onClick={save}
                    disabled={!dirty || updateFile.isPending}
                    variant="contained"
                    size="small"
                    startIcon={<SaveIcon />}
                >
                    保存
                </Button>
            </Stack>

            {updateFile.isError && (
                <Alert severity="error" sx={{ borderRadius: 0 }}>
                    保存に失敗しました: {updateFile.error.message}
                </Alert>
            )}

            <Box sx={{ display: 'flex', flexGrow: 1, minHeight: 0, p: mode === 'preview' ? 0 : 2, gap: 2 }}>
                {mode !== 'preview' && <Box sx={{ flex: 1, minWidth: 0 }}>{editor}</Box>}
                {mode !== 'edit' && (
                    <Box
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            borderLeft: mode === 'split' ? 1 : 0,
                            borderColor: 'divider',
                        }}
                    >
                        {preview}
                    </Box>
                )}
            </Box>
        </Box>
    );
}
