import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';

const MAX = 200; // yaddaşda saxlanan maksimum mesaj sayı
// unread: { total, private:[{userId,count}], groups:[{groupId,count}], clan:{count} } — PDF §8 oxunmamış göstəricisi
const initialState = {
  mode: 'global', target: null, global: [], priv: {}, clan: [], groups: [], activeGroup: null, groupMsgs: {},
  conversations: [], unread: { total: 0, private: [], groups: [], clan: null },
};

export const loadGlobal = createAsyncThunk('chat/loadGlobal', async (_, { rejectWithValue }) => {
  try { return await api('/chat/global?limit=50'); } catch (e) { return rejectWithValue(e.message); }
});

export const loadPrivate = createAsyncThunk('chat/loadPrivate', async (userId, { rejectWithValue }) => {
  try { return { userId: String(userId), items: await api(`/chat/private/${userId}?limit=50`) }; }
  catch (e) { return rejectWithValue(e.message); }
});

export const loadClan = createAsyncThunk('chat/loadClan', async (_, { rejectWithValue }) => {
  try { return await api('/clan-hub/chat?limit=50'); }
  catch (e) { return e.status === 403 ? [] : rejectWithValue(e.message); } // klanda deyil
});

// Qruplar: backend /api/groups
export const loadGroups = createAsyncThunk('chat/loadGroups', async (_, { rejectWithValue }) => {
  try { return await api('/groups'); } catch (e) { return rejectWithValue(e.message); }
});

export const loadGroupMessages = createAsyncThunk('chat/loadGroupMessages', async (id, { rejectWithValue }) => {
  try { return { id: String(id), items: await api(`/groups/${id}/messages?limit=50`) }; }
  catch (e) { return rejectWithValue(e.message); }
});

// POST /groups { name, memberIds } -> { group, skipped }
export const createGroup = createAsyncThunk('chat/createGroup', async ({ name, members }, { rejectWithValue }) => {
  try { return await api('/groups', { method: 'POST', body: { name, memberIds: members } }); }
  catch (e) { return rejectWithValue(e.message); }
});

export const loadConversations = createAsyncThunk('chat/conversations', async (_, { rejectWithValue }) => {
  try { return await api('/chat/conversations?limit=50'); } catch (e) { return rejectWithValue(e.message); }
});

export const loadUnread = createAsyncThunk('chat/unread', async (_, { rejectWithValue }) => {
  try { return await api('/chat/unread'); } catch (e) { return rejectWithValue(e.message); }
});

// scope: private | group | clan
export const markChatRead = createAsyncThunk('chat/markRead', async ({ scope, id }, { dispatch, rejectWithValue }) => {
  try { const r = await api('/chat/read', { method: 'POST', body: { scope, ...(id ? { id: String(id) } : {}) } }); dispatch(loadUnread()); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

// Öz mesajını sil (moderator istənilən mesajı)
export const deleteMessage = createAsyncThunk('chat/delete', async (id, { rejectWithValue }) => {
  try { await api(`/chat/messages/${id}`, { method: 'DELETE' }); return { id: String(id) }; }
  catch (e) { return rejectWithValue(e.message); }
});

const pushUnique = (list, m) => {
  if (list.some((x) => x.id === m.id)) return list;
  const next = [...list, m];
  return next.length > MAX ? next.slice(-MAX) : next;
};
const dropId = (list, id) => list.filter((m) => String(m.id) !== String(id));

const slice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setChatMode: (s, a) => { s.mode = a.payload; }, // 'global' | 'private' | 'clan' | 'group'
    openPrivate: (s, a) => { s.target = { id: String(a.payload.id), username: a.payload.username }; s.mode = 'private'; },
    closePrivate: (s) => { s.target = null; },
    openGroup: (s, a) => { s.activeGroup = { id: String(a.payload.id), name: a.payload.name }; s.mode = 'group'; },
    // socket: chat:message -> { message, meId }
    addMessage: (s, a) => {
      const { message: m, meId } = a.payload;
      if (m.type === 'global') { s.global = pushUnique(s.global, m); return; }
      if (m.type === 'clan') { s.clan = pushUnique(s.clan, m); return; }
      if (m.type === 'group') { const g = String(m.group); s.groupMsgs[g] = pushUnique(s.groupMsgs[g] || [], m); return; }
      const other = String(m.sender) === String(meId) ? String(m.recipient) : String(m.sender);
      s.priv[other] = pushUnique(s.priv[other] || [], m);
    },
    // socket: chat:deleted -> { id }
    messageRemoved: (s, a) => {
      const id = a.payload.id;
      s.global = dropId(s.global, id);
      s.clan = dropId(s.clan, id);
      Object.keys(s.priv).forEach((k) => { s.priv[k] = dropId(s.priv[k], id); });
      Object.keys(s.groupMsgs).forEach((k) => { s.groupMsgs[k] = dropId(s.groupMsgs[k], id); });
    },
  },
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(loadGlobal.fulfilled, (s, a) => { s.global = a.payload; })
      .addCase(loadPrivate.fulfilled, (s, a) => { s.priv[a.payload.userId] = a.payload.items; })
      .addCase(loadClan.fulfilled, (s, a) => { s.clan = a.payload; })
      .addCase(loadGroups.fulfilled, (s, a) => { s.groups = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(loadGroupMessages.fulfilled, (s, a) => { s.groupMsgs[a.payload.id] = a.payload.items; })
      .addCase(loadConversations.fulfilled, (s, a) => { s.conversations = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(loadUnread.fulfilled, (s, a) => { if (a.payload) s.unread = a.payload; })
      .addCase(deleteMessage.fulfilled, (s, a) => { slice.caseReducers.messageRemoved(s, { payload: a.payload }); })
      .addCase(createGroup.fulfilled, (s, a) => {
        const g = a.payload.group || a.payload;
        s.groups.unshift(g);
        s.activeGroup = { id: String(g.id), name: g.name };
        s.mode = 'group';
      });
  },
});

export const { setChatMode, openPrivate, closePrivate, openGroup, addMessage, messageRemoved } = slice.actions;
export default slice.reducer;