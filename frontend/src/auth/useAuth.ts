import { useContext } from 'react';
import { AuthContext, type AuthContextValue } from './context';

export const useAuth = (): AuthContextValue => {
    const value = useContext(AuthContext);
    if (!value) throw new Error('useAuth は AuthProvider の内側で呼ぶこと');
    return value;
};
