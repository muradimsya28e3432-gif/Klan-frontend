import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';
import { fetchClans } from './clansSlice';
import { fetchProfile } from './usersSlice';

// clan: { id, name, logo, cover, description, rules, requirements, joinMode:'open'|'closed', level, points, rank,
//   wins, losses, memberCount, trophies:[{id,name,icon,date}], myRole:'leader'|'deputy'|'member'|null,
//   inviteCode (yalnız rəhbərə), members:[{id,username,role,points,level}] }
const initialState = { clan: null, loading: false, missing: false, announcements: [], battles: [] };

const fail = (e, rejectWithValue) => rejectWithValue(e.message, { status: e.status });

export const fetchClanProfile = createAsyncThunk('clanProfile/profile', async (id, { rejectWithValue }) => {
  try { return await api(`/clans/${id}`); } catch (e) { return fail(e, rejectWithValue); }
});

// PATCH /clans/:id { description, rules, requirements, joinMode, logo, cover }
export const updateClanSettings = createAsyncThunk('clanProfile/settings', async ({ id, ...body }, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/${id}`, { method: 'PATCH', body }); dispatch(fetchClanProfile(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// POST /clans/:id/members/:userId/role { role: 'deputy' | 'member' }
export const setMemberRole = createAsyncThunk('clanProfile/role', async ({ id, userId, role }, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/${id}/members/${userId}/role`, { method: 'POST', body: { role } }); dispatch(fetchClanProfile(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

export const kickMember = createAsyncThunk('clanProfile/kick', async ({ id, userId }, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/${id}/members/${userId}`, { method: 'DELETE' }); dispatch(fetchClanProfile(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// POST /clans/:id/invite -> yeni dəvət kodu yaradır
export const regenInvite = createAsyncThunk('clanProfile/invite', async (id, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/${id}/invite`, { method: 'POST' }); dispatch(fetchClanProfile(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// POST /clans/join-by-code { code } -> açıq klanda dərhal qoşulur, qapalıda istək göndərir
export const joinByCode = createAsyncThunk('clanProfile/joinByCode', async (code, { dispatch, rejectWithValue }) => {
  try {
    const r = await api('/clans/join-by-code', { method: 'POST', body: { code } });
    dispatch(fetchProfile()); dispatch(fetchClans());
    return r;
  } catch (e) { return rejectWithValue(e.message); }
});

export const fetchAnnouncements = createAsyncThunk('clanProfile/announcements', async (id, { rejectWithValue }) => {
  try { return await api(`/clans/${id}/announcements?limit=30`); } catch (e) { return fail(e, rejectWithValue); }
});
export const postAnnouncement = createAsyncThunk('clanProfile/postAnn', async ({ id, text }, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/${id}/announcements`, { method: 'POST', body: { text } }); dispatch(fetchAnnouncements(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});
export const deleteAnnouncement = createAsyncThunk('clanProfile/delAnn', async ({ id, annId }, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/${id}/announcements/${annId}`, { method: 'DELETE' }); dispatch(fetchAnnouncements(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// GET /clans/:id/battles -> [{ id, title, format, opponent, result:'win'|'loss'|'draw', scoreFor, scoreAgainst, endedAt }]
export const fetchClanBattles = createAsyncThunk('clanProfile/battles', async (id, { rejectWithValue }) => {
  try { return await api(`/clans/${id}/battles?limit=30`); } catch (e) { return fail(e, rejectWithValue); }
});

const slice = createSlice({
  name: 'clanProfile',
  initialState,
  reducers: { clearClanProfile: () => initialState },
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchClanProfile.pending, (s) => { s.loading = true; s.missing = false; })
      .addCase(fetchClanProfile.fulfilled, (s, a) => { s.loading = false; s.clan = a.payload; })
      .addCase(fetchClanProfile.rejected, (s, a) => { s.loading = false; if (a.meta.status === 404) s.missing = true; })
      .addCase(fetchAnnouncements.fulfilled, (s, a) => { s.announcements = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(fetchClanBattles.fulfilled, (s, a) => { s.battles = Array.isArray(a.payload) ? a.payload : []; });
  },
});

export const { clearClanProfile } = slice.actions;
export default slice.reducer;