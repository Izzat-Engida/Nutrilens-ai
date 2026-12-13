import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}

/**
 * Who is signed in. Clerk owns the session (and keeps it between launches);
 * this mirrors it for the app: `signedIn` follows Clerk, `user` is the
 * NutriLens account from `GET /api/accounts/account/`.
 */
interface AuthState {
  signedIn: boolean;
  user: User | null;
  /** True until Clerk has loaded the stored session. */
  isRestoring: boolean;
}

const initialState: AuthState = {
  signedIn: false,
  user: null,
  isRestoring: true,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSignedIn: (state, action: PayloadAction<boolean>) => {
      state.signedIn = action.payload;
      state.isRestoring = false;
      if (!action.payload) state.user = null;
    },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },
    logout: (state) => {
      state.signedIn = false;
      state.user = null;
      state.isRestoring = false;
    },
  },
});

export const { setSignedIn, setUser, logout } = authSlice.actions;

export default authSlice.reducer;
