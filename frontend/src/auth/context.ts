import { createContext } from 'react';

export type AuthContextValue = {
    token: string | null;
    signIn: (token: string) => void;
    signOut: () => void;
};

// Provider の外で使われたことを検知できるよう、初期値は null にしておく
export const AuthContext = createContext<AuthContextValue | null>(null);
