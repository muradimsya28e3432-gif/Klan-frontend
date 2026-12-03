import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';
import { fetchDuel, duelUpdated } from './duelSlice';
import { toQepik } from '../utils/money';
import { qs } from '../utils/apiAction';

// Admin + moderator paneli. Yeni bölmələr (şikayətlər, klanlar, konfiqurasiya, audit, dəstək ...) birbaşa api() ilə işləyir,
// burada yalnız bir neçə ekranın paylaşdığı vəziyyət saxlanılır.
const initialState = {
  permissions: null, stats: null, users: [], payouts: [], withdrawals: [], seasons: [], battles: [], disputes: [],
};

// xətanı mesaj kimi qaytaran sarğı (uiSlice onu bildiriş kimi göstərir)
const wrap = (fn) => async (arg, thunk) => {
  try { return await fn(arg, thunk); } catch (e) { return thunk.rejectWithValue(e.message, { status: e.status }); }
};

// GET /admin/me -> { role, permissions: { 'users.view': true, finance: false, ... } }
export const fetchAdminMe = createAsyncThunk('admin/me', wrap(() => api('/admin/me')));

export const fetchAdminStats = createAsyncThunk('admin/stats', wrap(() => api('/admin/stats')));
export const fetchWithdrawals = createAsyncThunk('admin/withdrawals', wrap(() => api('/admin/platform/withdrawals?limit=20')));

// q: ad, U-ID, daxili ID; role: user|moderator|admin; status: banned|muted|suspended
export const fetchAdminUsers = createAsyncThunk('admin/users', wrap((f = {}) => {
  const p = typeof f === 'string' ? { q: f } : f;
  return api(`/admin/users${qs({ limit: 50, q: p.q, role: p.role, status: p.status })}`);
}));
export const setBan = createAsyncThunk('admin/ban', wrap(({ id, banned, reason }) => api(`/admin/users/${id}/${banned ? 'ban' : 'unban'}`, { method: 'POST', body: reason ? { reason } : {} })));

export const adminCreateDuel = createAsyncThunk('admin/createDuel', wrap(async (body, { dispatch }) => {
  const r = await api('/admin/duels', { method: 'POST', body });
  dispatch(fetchDuel());
  return r;
}));

// immediate: etiraz müddəti olmadan yekunlaşdır; void: ləğv et (hədiyyələr qaytarılır)
export const adminFinishDuel = createAsyncThunk('admin/finishDuel', wrap(async (arg, { dispatch }) => {
  const { id, immediate, void: isVoid, reason } = typeof arg === 'string' ? { id: arg } : arg;
  const body = { ...(immediate ? { immediate: true } : {}), ...(isVoid ? { void: true } : {}), ...(reason ? { reason } : {}) };
  const r = await api(`/admin/duels/${id}/finish`, { method: 'POST', body });
  dispatch(duelUpdated(r));
  dispatch(fetchAdminStats());
  return r;
}));

export const fetchAdminPayouts = createAsyncThunk('admin/payouts', wrap((status) => api(`/admin/payouts${qs({ limit: 50, status })}`)));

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

// mövsümlər (yalnız admin)
export const fetchSeasons = createAsyncThunk('admin/seasons', wrap(() => api('/admin/seasons')));
export const endSeason = createAsyncThunk('admin/endSeason', wrap(async (_, { dispatch }) => {
  const r = await api('/admin/seasons/end', { method: 'POST' });
  dispatch(fetchSeasons());
  return r;
}));

// Döyüşlər: siyahı açıq endpointdən (status: active | review | finished), idarə /admin/duels/:id/finish ilə
export const fetchAdminBattles = createAsyncThunk('admin/battles', wrap(({ status = 'active', kind = '' } = {}) => api(`/battles${qs({ status, kind, limit: 50 })}`)));
export const finishBattle = createAsyncThunk('admin/finishBattle', wrap(({ id, immediate, void: isVoid, reason }) => api(`/admin/duels/${id}/finish`, {
  method: 'POST', body: { ...(immediate ? { immediate: true } : {}), ...(isVoid ? { void: true } : {}), ...(reason ? { reason } : {}) },
})));

// Nəticəyə etirazlar: status open | resolved
export const fetchDisputes = createAsyncThunk('admin/disputes', wrap((status = 'open') => api(`/admin/disputes${qs({ status, limit: 50 })}`)));
// action: uphold (ilkin nəticə qalır) | override (qalibi dəyiş: winner A|B|draw) | void (ləğv, hədiyyələr qaytarılır)
export const resolveDispute = createAsyncThunk('admin/resolveDispute', wrap(({ duelId, action, winner, note }) => api(`/admin/battles/${duelId}/resolve`, {
  method: 'POST', body: { action, ...(action === 'override' ? { winner } : {}), ...(note ? { note } : {}) },
})));

const slice = createSlice({
  name: 'admin',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchAdminMe.fulfilled, (s, a) => { s.permissions = a.payload.permissions || {}; })
      .addCase(fetchAdminStats.fulfilled, (s, a) => { s.stats = a.payload; })
      .addCase(fetchWithdrawals.fulfilled, (s, a) => { s.withdrawals = a.payload; })
      .addCase(fetchAdminUsers.fulfilled, (s, a) => { s.users = a.payload; })
      .addCase(setBan.fulfilled, (s, a) => {
        const u = s.users.find((x) => String(x._id) === String(a.payload.id));
        if (u) u.isBanned = a.payload.isBanned;
      })
      .addCase(fetchAdminPayouts.fulfilled, (s, a) => { s.payouts = a.payload; })
      .addCase(approvePayout.fulfilled, (s, a) => {
        const p = s.payouts.find((x) => String(x._id) === String(a.payload.id));
        if (p) p.status = a.payload.status;
      })
      .addCase(rejectPayout.fulfilled, (s, a) => {
        const p = s.payouts.find((x) => String(x._id) === String(a.payload.id));
        if (p) p.status = a.payload.status;
      })
      .addCase(fetchSeasons.fulfilled, (s, a) => { s.seasons = a.payload; })
      .addCase(fetchAdminBattles.fulfilled, (s, a) => { s.battles = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(fetchDisputes.fulfilled, (s, a) => { s.disputes = Array.isArray(a.payload) ? a.payload : []; });
  },
});

export default slice.reducer;