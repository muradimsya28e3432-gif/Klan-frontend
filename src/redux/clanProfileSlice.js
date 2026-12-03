import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';
import { fetchClans } from './clansSlice';
import { fetchProfile } from './usersSlice';

// clan: GET /clans/:id/profile — { id, publicId, name, description, rules, logoUrl, coverUrl, joinPolicy, minLevel, leader,
//   memberCount, maxMembers, joinButton, level, levelFrom, levelTo, stats:{...}, fund, badges, trophies, achievements,
//   recentHistory, viewer:{ isMember, role, permissions:{ manageRequests, announce, pin, invite, kick, battle, setRoles, editSettings }, invite } }
// İdarəetmə əməliyyatları yalnız ÖZ klanınız üçündür (backend: /clans/me/...)
const initialState = { clan: null, loading: false, missing: false, members: [], announcements: [], battles: [], history: [], tournaments: [] };

const fail = (e, rejectWithValue) => rejectWithValue(e.message, { status: e.status });

export const fetchClanProfile = createAsyncThunk('clanProfile/profile', async (id, { rejectWithValue }) => {
  try { return await api(`/clans/${id}/profile`); } catch (e) { return fail(e, rejectWithValue); }
});

export const fetchClanMembersList = createAsyncThunk('clanProfile/members', async (id, { rejectWithValue }) => {
  try { return await api(`/clans/${id}/members`); } catch (e) { return fail(e, rejectWithValue); }
});

const refresh = (dispatch, id) => { dispatch(fetchClanProfile(id)); dispatch(fetchClanMembersList(id)); };

// PATCH /clans/me/settings { name, description, rules, logoUrl, coverUrl, joinPolicy, minLevel }
export const updateClanSettings = createAsyncThunk('clanProfile/settings', async ({ id, ...body }, { dispatch, rejectWithValue }) => {
  try { const r = await api('/clans/me/settings', { method: 'PATCH', body }); refresh(dispatch, id); dispatch(fetchClans()); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// role: deputy | officer | member (yalnız lider)
export const setMemberRole = createAsyncThunk('clanProfile/role', async ({ id, userId, role }, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/me/members/${userId}/role`, { method: 'PATCH', body: { role } }); refresh(dispatch, id); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

export const kickMember = createAsyncThunk('clanProfile/kick', async ({ id, userId }, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/me/members/${userId}/kick`, { method: 'POST' }); refresh(dispatch, id); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

export const transferLeadership = createAsyncThunk('clanProfile/transfer', async ({ id, userId }, { dispatch, rejectWithValue }) => {
  try { const r = await api('/clans/me/transfer', { method: 'POST', body: { userId } }); refresh(dispatch, id); dispatch(fetchProfile()); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// Dəvət kodu: expiresInDays (1-30) və ya null (müddətsiz)
export const regenInvite = createAsyncThunk('clanProfile/invite', async ({ id, expiresInDays = 7 }, { dispatch, rejectWithValue }) => {
  try { const r = await api('/clans/me/invite', { method: 'POST', body: { expiresInDays } }); dispatch(fetchClanProfile(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

export const revokeInvite = createAsyncThunk('clanProfile/revokeInvite', async (id, { dispatch, rejectWithValue }) => {
  try { const r = await api('/clans/me/invite', { method: 'DELETE' }); dispatch(fetchClanProfile(id)); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// POST /clans/join-by-code { code } -> qapalı klanlara da qoşulur
export const joinByCode = createAsyncThunk('clanProfile/joinByCode', async (code, { dispatch, rejectWithValue }) => {
  try {
    const r = await api('/clans/join-by-code', { method: 'POST', body: { code } });
    dispatch(fetchProfile()); dispatch(fetchClans());
    return r;
  } catch (e) { return rejectWithValue(e.message); }
});

// Elanlar (yalnız klan üzvləri görür)
export const fetchAnnouncements = createAsyncThunk('clanProfile/announcements', async (_, { rejectWithValue }) => {
  try { return await api('/clans/me/announcements'); } catch (e) { return fail(e, rejectWithValue); }
});
export const postAnnouncement = createAsyncThunk('clanProfile/postAnn', async ({ title, text, pinned }, { dispatch, rejectWithValue }) => {
  try { const r = await api('/clans/me/announcements', { method: 'POST', body: { text, ...(title ? { title } : {}), ...(pinned ? { pinned: true } : {}) } }); dispatch(fetchAnnouncements()); return r; }
  catch (e) { return rejectWithValue(e.message); }
});
export const deleteAnnouncement = createAsyncThunk('clanProfile/delAnn', async ({ annId }, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/me/announcements/${annId}`, { method: 'DELETE' }); dispatch(fetchAnnouncements()); return r; }
  catch (e) { return rejectWithValue(e.message); }
});
export const pinAnnouncement = createAsyncThunk('clanProfile/pinAnn', async ({ annId, pinned }, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/clans/me/announcements/${annId}/pin`, { method: 'POST', body: { pinned } }); dispatch(fetchAnnouncements()); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// status: active | pending (yalnız üzvlər) | finished
export const fetchClanBattles = createAsyncThunk('clanProfile/battles', async ({ id, status = 'finished' }, { rejectWithValue }) => {
  try { return await api(`/clans/${id}/battles?status=${status}&limit=30`); } catch (e) { return fail(e, rejectWithValue); }
});

export const fetchClanHistory = createAsyncThunk('clanProfile/history', async (id, { rejectWithValue }) => {
  try { return await api(`/clans/${id}/history?limit=30`); } catch (e) { return fail(e, rejectWithValue); }
});

export const fetchClanTournaments = createAsyncThunk('clanProfile/tournaments', async ({ id, status = 'active' }, { rejectWithValue }) => {
  try { return await api(`/clans/${id}/tournaments?status=${status}&limit=30`); } catch (e) { return fail(e, rejectWithValue); }
});

const arr = (p) => (Array.isArray(p) ? p : []);

const slice = createSlice({
  name: 'clanProfile',
  initialState,
  reducers: { clearClanProfile: () => initialState },
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchClanProfile.pending, (s) => { s.loading = true; s.missing = false; })
      .addCase(fetchClanProfile.fulfilled, (s, a) => { s.loading = false; s.clan = a.payload; })
      .addCase(fetchClanProfile.rejected, (s, a) => { s.loading = false; if ([400, 404].includes(a.meta.status)) s.missing = true; })
      .addCase(fetchClanMembersList.fulfilled, (s, a) => { s.members = arr(a.payload); })
      .addCase(fetchAnnouncements.fulfilled, (s, a) => { s.announcements = arr(a.payload); })
      .addCase(fetchAnnouncements.rejected, (s) => { s.announcements = []; })
      .addCase(fetchClanBattles.fulfilled, (s, a) => { s.battles = arr(a.payload); })
      .addCase(fetchClanBattles.rejected, (s) => { s.battles = []; })
      .addCase(fetchClanHistory.fulfilled, (s, a) => { s.history = arr(a.payload); })
      .addCase(fetchClanTournaments.fulfilled, (s, a) => { s.tournaments = arr(a.payload); });
  },
});

export const { clearClanProfile } = slice.actions;
export default slice.reducer;