import { create } from "zustand";

interface User {
    id: string;
    phone: string;
    username?: string;
    displayName?: string;
    bio?: string;
    avatarUrl?: string;
    isActive: boolean;
    role: string;
    createdAt: string;
    lastSeen?: string;
}

interface AuthState {
    user: User | null;
    setUser: (user: User) => void;
    clearUser: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    setUser: (user) => set({ user }),
    clearUser: () => set({ user: null }),
}));
