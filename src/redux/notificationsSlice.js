import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';
import { qs } from '../utils/apiAction';

// YENİ (PDF §8, §10): bildiriş mərkəzi — kateqoriyalar: message, invite, battle, gift, transaction, social, system, security
const initialState = { items: [], unread: 0, byCategory: {}, category: '', loading: false, settings: null };

export const fetchNotifications = createAsyncThunk('notifications/list', async ({ category = '', unread } = {}, { rejectWithValue }) => {
  try { return await api(`/notifications${qs({ category, unread: unread ? 'true' : '', limit: 50 })}`); }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchNotificationCounts = createAsyncThunk('notifications/counts', async (_, { rejectWithValue }) => {
  try { return await api('/notifications/counts'); } catch (e) { return rejectWithValue(e.message); }
});

// body: { ids:[...] } | { category } | { all:true }
export const markNotificationsRead = createAsyncThunk('notifications/read', async (body, { dispatch, rejectWithValue }) => {
  try { const r = await api('/notifications/read', { method: 'POST', body }); dispatch(fetchNotificationCounts()); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

export const removeNotification = createAsyncThunk('notifications/remove', async (id, { rejectWithValue }) => {
  try { await api(`/notifications/${id}`, { method: 'DELETE' }); return id; } catch (e) { return rejectWithValue(e.message); }
});

export const clearNotifications = createAsyncThunk('notifications/clear', async (all, { dispatch, rejectWithValue }) => {
  try { const r = await api(`/notifications${all ? '?all=true' : ''}`, { method: 'DELETE' }); dispatch(fetchNotifications({})); dispatch(fetchNotificationCounts()); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchNotifySettings = createAsyncThunk('notifications/settings', async (_, { rejectWithValue }) => {
  try { return await api('/notifications/settings'); } catch (e) { return rejectWithValue(e.message); }
});

export const updateNotifySettings = createAsyncThunk('notifications/saveSettings', async (patch, { rejectWithValue }) => {
  try { return await api('/notifications/settings', { method: 'PATCH', body: patch }); } catch (e) { return rejectWithValue(e.message); }
});

const slice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    // socket: notification:new -> { notification, unread }
    notificationPushed: (s, a) => {
      const n = a.payload.notification;
      if (n) {
        const existed = s.items.some((x) => x.id === n.id); // qruplaşdırılmış bildiriş (məs. "3 yeni mesaj") yenilənib
        s.items = [n, ...s.items.filter((x) => x.id !== n.id)].slice(0, 100);
        if (!n.read && !existed) s.byCategory[n.category] = (s.byCategory[n.category] || 0) + 1;
      }
      if (Number.isFinite(a.payload.unread)) s.unread = a.payload.unread;
    },
    unreadSet: (s, a) => { if (Number.isFinite(a.payload)) s.unread = a.payload; }, // socket: notification:read
  },
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchNotifications.pending, (s, a) => { s.loading = true; s.category = (a.meta.arg && a.meta.arg.category) || ''; })
      .addCase(fetchNotifications.fulfilled, (s, a) => { s.loading = false; s.items = a.payload.items || []; s.unread = a.payload.unread ?? s.unread; })
      .addCase(fetchNotifications.rejected, (s) => { s.loading = false; })
      .addCase(fetchNotificationCounts.fulfilled, (s, a) => { s.unread = a.payload.total; s.byCategory = a.payload.byCategory || {}; })
      .addCase(markNotificationsRead.fulfilled, (s, a) => {
        const body = a.meta.arg || {};
        s.items.forEach((n) => {
          if (body.all || (body.category && n.category === body.category) || (body.ids && body.ids.includes(n.id))) n.read = true;
        });
        s.unread = a.payload.unread;
      })
      .addCase(removeNotification.fulfilled, (s, a) => { s.items = s.items.filter((n) => n.id !== a.payload); })
      .addCase(fetchNotifySettings.fulfilled, (s, a) => { s.settings = a.payload; })
      .addCase(updateNotifySettings.fulfilled, (s, a) => { s.settings = a.payload; });
  },
});

export const { notificationPushed, unreadSet } = slice.actions;
export default slice.reducer;