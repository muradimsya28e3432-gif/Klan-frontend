import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';
import { qs } from '../utils/apiAction';

// Backend: GET /api/tournaments -> [{ id, name, kind:user|clan, size, status:registration|running|finished|cancelled,
//   period:once|daily|weekly|monthly|season, startsAt, prizeXp, minLevel, participantCount, prize:{pool,first,second,thirdEach}|null,
//   rounds, currentRound, winner, runnerUp }]. Turnirlər pulsuzdur (giriş haqqı yoxdur), mükafat əvvəlcədən açıqlanır.
const initialState = { list: [], loading: false, current: null, curLoading: false };

export const fetchTournaments = createAsyncThunk('tournaments/list', async ({ status, period, kind } = {}, { rejectWithValue }) => {
  try { return await api(`/tournaments${qs({ status, period, kind, limit: 50 })}`); }
  catch (e) { return rejectWithValue(e.message); }
});

// cədvəl + iştirakçılar + mənim qeydiyyatım
export const fetchTournament = createAsyncThunk('tournaments/one', async (id, { rejectWithValue }) => {
  try { return await api(`/tournaments/${id}`); } catch (e) { return rejectWithValue(e.message); }
});

export const joinTournament = createAsyncThunk('tournaments/join', async (id, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/tournaments/${id}/register`, { method: 'POST' }); dispatch(fetchTournament(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

export const leaveTournament = createAsyncThunk('tournaments/leave', async (id, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/tournaments/${id}/unregister`, { method: 'POST' }); dispatch(fetchTournament(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

const slice = createSlice({
  name: 'tournaments',
  initialState,
  reducers: { closeTournament: (s) => { s.current = null; } },
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchTournaments.pending, (s) => { s.loading = true; })
      .addCase(fetchTournaments.fulfilled, (s, a) => { s.loading = false; s.list = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(fetchTournaments.rejected, (s) => { s.loading = false; })
      .addCase(fetchTournament.pending, (s) => { s.curLoading = true; })
      .addCase(fetchTournament.fulfilled, (s, a) => {
        s.curLoading = false; s.current = a.payload;
        const i = s.list.findIndex((x) => x.id === a.payload.id);
        if (i >= 0) s.list[i] = { ...s.list[i], participantCount: a.payload.participantCount, status: a.payload.status };
      })
      .addCase(fetchTournament.rejected, (s) => { s.curLoading = false; })
      .addCase(joinTournament.fulfilled, (s, a) => {
        const t = s.list.find((x) => x.id === a.meta.arg);
        if (t) t.participantCount = a.payload.participantCount;
      });
  },
});

export const { closeTournament } = slice.actions;
export default slice.reducer;