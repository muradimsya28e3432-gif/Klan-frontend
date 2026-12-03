import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';
import { qs } from '../utils/apiAction';

// Backend: /api/battles — çağırış → qəbul → canlı → nəticənin təsdiqi / etiraz. Döyüş formatı: utils/battle.js
const initialState = { list: [], loading: false, current: null, curLoading: false, curMissing: false, incoming: [], mine: { current: [], recent: [] } };

const fail = (e, rejectWithValue) => rejectWithValue(e.message, { status: e.status });

// status: active | review | finished; kind: city | user | clan | team
export const fetchBattles = createAsyncThunk('battles/list', async ({ kind = '', status = 'active' } = {}, { rejectWithValue }) => {
  try { return await api(`/battles${qs({ kind, status, limit: 30 })}`); }
  catch (e) { return fail(e, rejectWithValue); }
});

export const fetchBattle = createAsyncThunk('battles/one', async (id, { rejectWithValue }) => {
  try { return await api(`/battles/${id}`); } catch (e) { return fail(e, rejectWithValue); }
});

export const fetchBattleIncoming = createAsyncThunk('battles/incoming', async (_, { rejectWithValue }) => {
  try { return await api('/battles/incoming'); } catch (e) { return fail(e, rejectWithValue); }
});

export const fetchMyBattles = createAsyncThunk('battles/mine', async (_, { rejectWithValue }) => {
  try { return await api('/battles/mine'); } catch (e) { return fail(e, rejectWithValue); }
});

// Çağırış: type = user | clan | team
//  user/clan: { targetId, durationMin }
//  team:      { targetId (rəqib qrup), fromGroupId, size: 2|5, roster: [userId...], durationMin }
export const challenge = createAsyncThunk('battles/challenge', async ({ type, targetId, durationMin, fromGroupId, size, roster }, { dispatch, rejectWithValue }) => {
  try {
    const body = type === 'team' ? { fromGroupId, size, roster, durationMin } : { durationMin };
    const r = await api(`/battles/challenge/${type === 'team' ? 'team' : type}/${targetId}`, { method: 'POST', body });
    dispatch(fetchMyBattles());
    return r;
  } catch (e) { return rejectWithValue(e.message); }
});

// action: accept | decline | cancel. Komanda döyüşünü qəbul edəndə roster lazımdır
export const respondChallenge = createAsyncThunk('battles/respond', async ({ id, action, roster }, { dispatch, rejectWithValue }) => {
  try {
    const r = await api(`/battles/${id}/${action}`, { method: 'POST', body: action === 'accept' && roster ? { roster } : {} });
    dispatch(fetchBattleIncoming()); dispatch(fetchMyBattles());
    return r;
  } catch (e) { dispatch(fetchBattleIncoming()); return rejectWithValue(e.message); }
});

// Nəticəni təsdiqlə (iki tərəf təsdiqləyəndə dərhal yekunlaşır)
export const confirmResult = createAsyncThunk('battles/confirm', async (id, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/battles/${id}/confirm`, { method: 'POST' }); dispatch(fetchBattle(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// Etiraz: reason = cheating | technical | wrong_result | rules | other; evidenceUrl yalnız https://
export const fileDispute = createAsyncThunk('battles/dispute', async ({ id, reason, note, evidenceUrl }, { dispatch, rejectWithValue }) => {
  try {
    const r = await api(`/battles/${id}/dispute`, { method: 'POST', body: { reason, ...(note ? { note } : {}), ...(evidenceUrl ? { evidenceUrl } : {}) } });
    dispatch(fetchBattle(id));
    return r;
  } catch (e) { return rejectWithValue(e.message); }
});

const merge = (old, u) => ({ ...old, ...u, stats: old.stats, headToHead: old.headToHead, viewer: old.viewer });

const slice = createSlice({
  name: 'battles',
  initialState,
  reducers: {
    // socket: duel:update (canlı xal tablosu, bütün döyüş növləri üçün eyni)
    battleUpdated: (s, a) => {
      const u = a.payload;
      if (!u || !u.id) return;
      if (s.current && String(s.current.id) === String(u.id)) s.current = merge(s.current, u);
      const i = s.list.findIndex((x) => String(x.id) === String(u.id));
      if (i >= 0) s.list[i] = { ...s.list[i], ...u };
    },
    challengeReceived: (s, a) => { if (a.payload && !s.incoming.some((x) => x.id === a.payload.id)) s.incoming.unshift(a.payload); },
  },
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchBattles.pending, (s) => { s.loading = true; })
      .addCase(fetchBattles.fulfilled, (s, a) => { s.loading = false; s.list = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(fetchBattles.rejected, (s) => { s.loading = false; })
      .addCase(fetchBattle.pending, (s) => { s.curLoading = true; s.curMissing = false; })
      .addCase(fetchBattle.fulfilled, (s, a) => { s.curLoading = false; s.current = a.payload; })
      .addCase(fetchBattle.rejected, (s, a) => { s.curLoading = false; if ([400, 404].includes(a.meta.status)) s.curMissing = true; })
      .addCase(fetchBattleIncoming.fulfilled, (s, a) => { s.incoming = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(fetchMyBattles.fulfilled, (s, a) => { s.mine = a.payload || { current: [], recent: [] }; });
  },
});

export const { battleUpdated, challengeReceived } = slice.actions;
export default slice.reducer;