import { useState, type FormEvent } from 'react';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Stack,
    Tab,
    Tabs,
    TextField,
    Typography,
} from '@mui/material';
import { ApiError } from '../api/client';
import * as authApi from '../api/auth';
import { useAuth } from '../auth/useAuth';

type Mode = 'login' | 'register';

// バックエンドの format: 'email'（ajv）と同じ判定。
// ドメイン末尾の (\.…)+ によりドットが1つ以上必須なので、test@test は通らない。
// backend/src/schemas/auth.schema.ts を変えたらこちらも合わせること
const EMAIL_PATTERN =
    /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;

// バックエンドのエラーは英語なので、画面に出す文言へ置き換える
const messageFor = (error: unknown, mode: Mode): string => {
    if (error instanceof ApiError) {
        if (error.status === 401) return 'メールアドレスまたはパスワードが違います';
        if (error.status === 409) return 'このメールアドレスは既に登録されています';
        if (error.status === 400) return '入力内容を確認してください';
        return error.message;
    }
    return mode === 'login' ? 'ログインに失敗しました' : '登録に失敗しました';
};

export function AuthPage() {
    const { signIn } = useAuth();
    const [mode, setMode] = useState<Mode>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    // コピペで前後に空白が入ることが多いので、送信前に落とす
    const trimmedEmail = email.trim();
    const emailInvalid = trimmedEmail.length > 0 && !EMAIL_PATTERN.test(trimmedEmail);
    // バックエンドのスキーマが minLength 8 なので同じ条件で弾く
    const passwordTooShort = password.length > 0 && password.length < 8;
    const canSubmit = EMAIL_PATTERN.test(trimmedEmail) && password.length >= 8 && !submitting;

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        if (!canSubmit) return;

        setSubmitting(true);
        setError(null);
        try {
            const { token } = mode === 'login'
                ? await authApi.login(trimmedEmail, password)
                : await authApi.register(trimmedEmail, password);
            signIn(token);
        } catch (caught) {
            setError(messageFor(caught, mode));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Box
            sx={{
                minHeight: '100dvh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: 2,
            }}
        >
            <Card sx={{ width: '100%', maxWidth: 420 }}>
                <CardContent>
                    <Typography variant="h5" component="h1" gutterBottom>
                        Memosidian
                    </Typography>

                    <Tabs
                        value={mode}
                        onChange={(_event, next: Mode) => {
                            setMode(next);
                            setError(null);
                        }}
                        sx={{ mb: 2 }}
                    >
                        <Tab label="ログイン" value="login" />
                        <Tab label="新規登録" value="register" />
                    </Tabs>

                    <Box component="form" onSubmit={handleSubmit} noValidate>
                        <Stack spacing={2}>
                            {error && <Alert severity="error">{error}</Alert>}

                            <TextField
                                label="メールアドレス"
                                type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                autoComplete="email"
                                error={emailInvalid}
                                helperText={
                                    emailInvalid
                                        ? 'メールアドレスの形式が正しくありません（例: you@example.com）'
                                        : ' '
                                }
                                fullWidth
                            />

                            <TextField
                                label="パスワード"
                                type="password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                                error={passwordTooShort}
                                helperText={passwordTooShort ? '8文字以上で入力してください' : ' '}
                                fullWidth
                            />

                            <Button type="submit" variant="contained" disabled={!canSubmit} size="large">
                                {mode === 'login' ? 'ログイン' : '登録する'}
                            </Button>
                        </Stack>
                    </Box>
                </CardContent>
            </Card>
        </Box>
    );
}
