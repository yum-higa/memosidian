import { useMemo } from 'react';
import { CssBaseline, ThemeProvider, createTheme, useMediaQuery } from '@mui/material';
import { useAuth } from './auth/useAuth';
import { AuthPage } from './components/AuthPage';
import { WorkspacePage } from './components/WorkspacePage';

function App() {
    const { token } = useAuth();
    const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');

    const theme = useMemo(
        () => createTheme({ palette: { mode: prefersDark ? 'dark' : 'light' } }),
        [prefersDark],
    );

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            {token === null ? <AuthPage /> : <WorkspacePage />}
        </ThemeProvider>
    );
}

export default App;
