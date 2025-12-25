import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { auth } from '../firebase/config';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import type { UserProfile } from '../../types/user';
import { userService } from '../user/userService';

interface AuthContextType {
    user: User | null;
    profile: UserProfile | null;
    loading: boolean;
    logout: () => Promise<void>;
    refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    profile: null,
    loading: true,
    logout: async () => { },
    refreshProfile: async () => { },
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    const refreshProfile = useCallback(async () => {
        if (user) {
            try {
                const up = await userService.getUserProfile(user.uid);
                if (up) {
                    setProfile(up);
                } else {
                    // Create minimal profile if not exists
                    const newProfile: UserProfile = {
                        uid: user.uid,
                        email: user.email || '',
                        displayName: user.displayName || '',
                        role: 'politician', // Default role
                        createdAt: Date.now(),
                        updatedAt: Date.now()
                    };
                    await userService.createUserProfile(newProfile);
                    setProfile(newProfile);
                }
            } catch (error) {
                console.error("Error in refreshProfile:", error);
                // Set a minimal emergency profile if everything fails to avoid lockouts
                setProfile({
                    uid: user.uid,
                    email: user.email || '',
                    displayName: user.displayName || 'Usuário',
                    role: 'volunteer',
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                } as UserProfile);
            }
        } else {
            setProfile(null);
        }
    }, [user]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            if (!currentUser) {
                setProfile(null);
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (user) {
            refreshProfile().finally(() => setLoading(false));
        }
    }, [user, refreshProfile]);

    const logout = () => signOut(auth);

    return (
        <AuthContext.Provider value={{ user, profile, loading, logout, refreshProfile }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
