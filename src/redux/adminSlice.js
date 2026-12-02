import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';
import { fetchDuel, duelUpdated } from './duelSlice';
import { toQepik } from '../utils/money';

// missing: backend-də endpoint hələ yoxdursa (404) true olur
const initialState = {
  stats: null, users: [], payouts: [], withdrawals: [], seasons: [],
  battles: [], disputes: [], missing: { battles: false, disputes: false },
};

// xətanı mesaj kimi qaytaran sarğı (uiSlice onu bildiriş kimi göstərir); status meta-da saxlanılır
const wrap = (fn) => async (arg, thunk) => {
  try { return await fn(arg, thunk); } catch (e) { return thunk.rejectWithValue(e.message, { status: e.status }); }
};

export const fetchAdminStats = createAsyncThunk('admin/stats', wrap(() => api('/admin/stats')));
export const fetchWithdrawals = createAsyncThunk('admin/withdrawals', wrap(() => api('/admin/platform/withdrawals?limit=20')));

export const fetchAdminUsers = createAsyncThunk('admin/users', wrap((q) => api(`/admin/users?limit=50${q ? `&q=${encodeURIComponent(q)}` : ''}`)));
export const setBan = createAsyncThunk('admin/ban', wrap(({ id, banned }) => api(`/admin/users/${id}/${banned ? 'ban' : 'unban'}`, { method: 'POST' })));

export const adminCreateDuel = createAsyncThunk('admin/createDuel', wrap(async (body, { dispatch }) => {
  const r = await api('/admin/duels', { method: 'POST', body });
  dispatch(fetchDuel());
  return r;
}));

export const adminFinishDuel = createAsyncThunk('admin/finishDuel', wrap(async (id, { dispatch }) => {
  const r = await api(`/admin/duels/${id}/finish`, { method: 'POST' });
  dispatch(duelUpdated(r));
  dispatch(fetchAdminStats());
  return r;
}));

export const fetchAdminPayouts = createAsyncThunk('admin/payouts', wrap((status) => api(`/admin/payouts?limit=50${status ? `&status=${status}` : ''}`)));

export const approvePayout = createAsyncThunk('admin/approve', wrap(async ({ id, providerRef }, { dispatch }) => {
  const r = await api(`/admin/payouts/${id}/approve`, { method: 'POST', body: providerRef ? { providerRef } : {} });
  dispatch(fetchAdminStats());
  return r;
}));

export const rejectPayout = createAsyncThunk('admin/reject', wrap(async ({ id, note }, { dispatch }) => {
  const r = await api(`/admin/payouts/${id}/reject`, { method: 'POST', body: note ? { note } : {} });
  dispatch(fetchAdminStats());
  return r;
}));

export const platformWithdraw = createAsyncThunk('admin/withdraw', wrap(async ({ amount, note }, { dispatch }) => {
  const r = await api('/admin/platform/withdraw', { method: 'POST', body: { amount: toQepik(amount), ...(note ? { note } : {}) } });
  dispatch(fetchAdminStats()); dispatch(fetchWithdrawals());
  return r;
}));

// mövsümlər
export const fetchSeasons = createAsyncThunk('admin/seasons', wrap(() => api('/admin/seasons')));
export const endSeason = createAsyncThunk('admin/endSeason', wrap(async (_, { dispatch }) => {
  const r = await api('/admin/seasons/end', { method: 'POST' });
  dispatch(fetchSeasons());
  return r;
}));

// YENİ: döyüşlərin idarəsi
export const fetchAdminBattles = createAsyncThunk('admin/battles', wrap((status) => api(`/admin/battles?limit=50${status ? `&status=${status}` : ''}`)));
// winner: 0 | 1 | 'draw'
export const confirmBattle = createAsyncThunk('admin/confirmBattle', wrap(({ id, winner }) => api(`/admin/battles/${id}/confirm`, { method: 'POST', body: { winner } })));
export const cancelBattle = createAsyncThunk('admin/cancelBattle', wrap((id) => api(`/admin/battles/${id}/cancel`, { method: 'POST' })));
export const adjustBattleScore = createAsyncThunk('admin/battleScore', wrap(({ id, team, delta }) => api(`/admin/battles/${id}/score`, { method: 'POST', body: { team, delta } })));

// YENİ: nəticəyə etirazlar
export const fetchDisputes = createAsyncThunk('admin/disputes', wrap((status) => api(`/admin/disputes?limit=50${status ? `&status=${status}` : ''}`)));
// valid: true = etiraz əsaslıdır, false = əsassızdır
export const resolveDispute = createAsyncThunk('admin/resolveDispute', wrap(({ id, valid, note }) => api(`/admin/disputes/${id}/resolve`, { method: 'POST', body: { valid, ...(note ? { note } : {}) } })));

const slice = createSlice({
  name: 'admin',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchAdminStats.fulfilled, (s, a) => { s.stats = a.payload; })
      .addCase(fetchWithdrawals.fulfilled, (s, a) => { s.withdrawals = a.payload; })
      .addCase(fetchAdminUsers.fulfilled, (s, a) => { s.users = a.payload; })
      .addCase(setBan.fulfilled, (s, a) => {
        const u = s.users.find((x) => x._id === a.payload.id);
        if (u) u.isBanned = a.payload.isBanned;
      })
      .addCase(fetchAdminPayouts.fulfilled, (s, a) => { s.payouts = a.payload; })
      .addCase(approvePayout.fulfilled, (s, a) => {
        const p = s.payouts.find((x) => x._id === a.payload.id);
        if (p) p.status = a.payload.status;
      })
      .addCase(rejectPayout.fulfilled, (s, a) => {
        const p = s.payouts.find((x) => x._id === a.payload.id);
        if (p) p.status = a.payload.status;
      })
      .addCase(fetchSeasons.fulfilled, (s, a) => { s.seasons = a.payload; })
      .addCase(fetchAdminBattles.fulfilled, (s, a) => { s.battles = Array.isArray(a.payload) ? a.payload : []; s.missing.battles = false; })
      .addCase(fetchAdminBattles.rejected, (s, a) => { if (a.meta.status === 404) s.missing.battles = true; })
      .addCase(fetchDisputes.fulfilled, (s, a) => { s.disputes = Array.isArray(a.payload) ? a.payload : []; s.missing.disputes = false; })
      .addCase(fetchDisputes.rejected, (s, a) => { if (a.meta.status === 404) s.missing.disputes = true; });
  },
});

export default slice.reducer;