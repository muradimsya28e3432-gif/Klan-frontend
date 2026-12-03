import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';

// localStorage-dakı tokeni oxuyur; vaxtı bitibsə və ya pozuqdursa silir
const readToken = () => {
  const t = localStorage.getItem('token');
  if (!t) return null;
  try {
    const payload = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp && payload.exp * 1000 < Date.now()) { localStorage.removeItem('token'); return null; }
    return t;
  } catch {
    localStorage.removeItem('token');
    return null;
  }
};

// mode: 'login' | 'register'. 2FA aktivdirsə backend { twoFactorRequired, tempToken } qaytarır
export const authenticate = createAsyncThunk('auth/authenticate', async ({ mode, username, password }, { rejectWithValue }) => {
  try { return await api(`/auth/${mode}`, { method: 'POST', body: { username, password }, token: null }); }
  catch (e) { return rejectWithValue(e.message); }
});

// YENİ (PDF §9): girişin 2-ci addımı — tətbiqdəki 6 rəqəmli kod və ya ehtiyat kod
export const verifyTwoFactor = createAsyncThunk('auth/2fa', async (code, { getState, rejectWithValue }) => {
  const tf = getState().auth.twoFactor;
  try { return await api('/auth/2fa/verify', { method: 'POST', body: { tempToken: tf && tf.tempToken, code }, token: null }); }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try { return (await api('/auth/me')).user; }
  catch (e) { return rejectWithValue({ status: e.status, message: e.message }); }
});

// Bu cihazdan çıx: serverdə sessiya bağlanır, sonra yerli çıxış
export const logoutServer = createAsyncThunk('auth/logoutServer', async (_, { dispatch }) => {
  try { await api('/auth/logout', { method: 'POST' }); } catch { /* token artıq etibarsızdırsa da çıxırıq */ }
  dispatch(slice.actions.logout());
});

const slice = createSlice({
  name: 'auth',
  initialState: { token: readToken(), user: null, loading: false, error: null, twoFactor: null },
  reducers: {
    logout: (s) => { s.token = null; s.user = null; s.error = null; s.twoFactor = null; },
    clearAuthError: (s) => { s.error = null; },
    cancelTwoFactor: (s) => { s.twoFactor = null; s.error = null; },
    setToken: (s, a) => { s.token = a.payload; }, // şifrə dəyişəndə / "bütün cihazlardan çıx" deyəndə yeni token
  },
  extraReducers: (b) => {
    b.addCase(authenticate.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(authenticate.fulfilled, (s, a) => {
        s.loading = false;
        if (a.payload.twoFactorRequired) { s.twoFactor = { tempToken: a.payload.tempToken }; return; }
        s.token = a.payload.token; s.user = a.payload.user;
      })
      .addCase(authenticate.rejected, (s, a) => { s.loading = false; s.error = a.payload || 'Xəta baş verdi'; })
      .addCase(verifyTwoFactor.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(verifyTwoFactor.fulfilled, (s, a) => { s.loading = false; s.twoFactor = null; s.token = a.payload.token; s.user = a.payload.user; })
      .addCase(verifyTwoFactor.rejected, (s, a) => {
        s.loading = false; s.error = a.payload || 'Kod yanlışdır';
        if (/yenidən daxil olun|müddəti bitib/i.test(a.payload || '')) s.twoFactor = null; // tempToken 5 dəqiqəlikdir
      })
      .addCase(fetchMe.fulfilled, (s, a) => { s.user = a.payload; })
      .addCase(fetchMe.rejected, (s, a) => {
        const st = a.payload && a.payload.status;
        if (st === 401 || st === 403) { s.token = null; s.user = null; } // token etibarsızdır / hesab dayandırılıb
      });
  },
});

export const { logout, clearAuthError, cancelTwoFactor, setToken } = slice.actions;
export default slice.reducer;