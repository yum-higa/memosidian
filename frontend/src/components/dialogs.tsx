import { useState } from 'react';
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    TextField,
} from '@mui/material';

type NameDialogProps = {
    open: boolean;
    title: string;
    label: string;
    initialValue?: string;
    submitLabel?: string;
    onSubmit: (name: string) => void;
    onClose: () => void;
};

// フォルダ / ファイルの作成とリネームで共通に使う名前入力ダイアログ
export function NameDialog({
    open,
    title,
    label,
    initialValue = '',
    submitLabel = '作成',
    onSubmit,
    onClose,
}: NameDialogProps) {
    const [value, setValue] = useState(initialValue);
    const [wasOpen, setWasOpen] = useState(open);

    // 開き直すたびに初期値へ戻す（前回の入力が残らないように）。
    // useEffect で setState すると余計な再レンダーが挟まるので、開閉が切り替わった瞬間にレンダー中で直す
    if (open !== wasOpen) {
        setWasOpen(open);
        if (open) setValue(initialValue);
    }

    const trimmed = value.trim();
    // バックエンドのスキーマが minLength 1 / maxLength 255 なので同じ条件で弾く
    const invalid = trimmed.length === 0 || trimmed.length > 255;

    const handleSubmit = () => {
        if (invalid) return;
        onSubmit(trimmed);
        onClose();
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle>{title}</DialogTitle>
            <DialogContent>
                <TextField
                    autoFocus
                    fullWidth
                    margin="dense"
                    label={label}
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') handleSubmit();
                    }}
                    error={trimmed.length > 255}
                    helperText={trimmed.length > 255 ? '255文字以内で入力してください' : ' '}
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>キャンセル</Button>
                <Button onClick={handleSubmit} disabled={invalid} variant="contained">
                    {submitLabel}
                </Button>
            </DialogActions>
        </Dialog>
    );
}

type ConfirmDialogProps = {
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onClose: () => void;
};

export function ConfirmDialog({ open, title, message, onConfirm, onClose }: ConfirmDialogProps) {
    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle>{title}</DialogTitle>
            <DialogContent>
                <DialogContentText>{message}</DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>キャンセル</Button>
                <Button
                    onClick={() => {
                        onConfirm();
                        onClose();
                    }}
                    color="error"
                    variant="contained"
                >
                    削除
                </Button>
            </DialogActions>
        </Dialog>
    );
}
