import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';

// Döyüş: { id, format, title, status:'upcoming'|'active'|'finished'|'disputed', rules, scoring, winnerRule,
//   startsAt, endsAt, updatedAt, confirmed, winner: teamIndex|'draw'|null, joined, myTeam, canDispute,
//   teams:[{ name, score, members:[{id,username,score}] }], stats:{ participants, totalPoints }, previous:[{id,title,winnerName}] }
const initialState = { list: [], loading: false, missing: false, current: null, curLoading: false, curMissing: false };

const fail = (e, rejectWithValue) => rejectWithValue(e.message, { status: e.status });

export const fetchBattles = createAsyncThunk('battles/list', async (format, { rejectWithValue }) => {
  try { return await api(`/battles?limit=30${format && format !== 'all' ? `&format=${format}` : ''}`); }
  catch (e) { return fail(e, rejectWithValue); }
}, { condition: (_, { getState }) => !getState().battles.missing });

export const fetchBattle = createAsyncThunk('battles/one', async (id, { rejectWithValue }) => {
  try { return await api(`/battles/${id}`); } catch (e) { return fail(e, rejectWithValue); }
});

export const createBattle = createAsyncThunk('battles/create', async (body, { dispatch, rejectWithValue }) => {
  try { const r = await api('/battles', { method: 'POST', body }); dispatch(fetchBattles('all')); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// POST /battles/:id/join { team? }
export const joinBattle = createAsyncThunk('battles/join', async ({ id, team }, { dispatch, rejectWithValue }) => {
  try {
    const r = await api(`/battles/${id}/join`, { method: 'POST', body: team != null ? { team } : {} });
    dispatch(fetchBattle(id)); dispatch(fetchBattles('all'));
    return r;
  } catch (e) { return rejectWithValue(e.message); }
});

// POST /battles/:id/dispute { reason, evidence? } -> nəticəyə etiraz
export const fileDispute = createAsyncThunk('battles/dispute', async ({ id, reason, evidence }, { dispatch, rejectWithValue }) => {
  try {
    const r = await api(`/battles/${id}/dispute`, { method: 'POST', body: { reason, ...(evidence ? { evidence } : {}) } });
    dispatch(fetchBattle(id));
    return r;
  } catch (e) { return rejectWithValue(e.message); }
});

const slice = createSlice({
  name: 'battles',
  initialState,
  reducers: {
    // socket: battle:update (canlı xal tablosu)
    battleUpdated: (s, a) => {
      const u = a.payload;
      if (s.current && s.current.id === u.id) s.current = { ...s.current, ...u };
      const i = s.list.findIndex((x) => x.id === u.id);
      if (i >= 0) s.list[i] = { ...s.list[i], ...u };
    },
  },
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchBattles.pending, (s) => { s.loading = true; })
      .addCase(fetchBattles.fulfilled, (s, a) => { s.loading = false; s.list = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(fetchBattles.rejected, (s, a) => { s.loading = false; if (a.meta.status === 404) s.missing = true; })
      .addCase(fetchBattle.pending, (s) => { s.curLoading = true; s.curMissing = false; })
      .addCase(fetchBattle.fulfilled, (s, a) => { s.curLoading = false; s.current = a.payload; })
      .addCase(fetchBattle.rejected, (s, a) => { s.curLoading = false; if (a.meta.status === 404) s.curMissing = true; });
  },
});

export const { battleUpdated } = slice.actions;
export default slice.reducer;