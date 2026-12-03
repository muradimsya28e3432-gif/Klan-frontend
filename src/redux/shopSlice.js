import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';
import { fetchBalance } from './walletSlice';
import { fetchProfile } from './usersSlice';

// Backend: GET /api/shop?type=&collection= -> [{ id, name, description, type, value, price, rarity, minLevel, left,
//   collection, durationDays, owned, expiresAt, renewable, equipped, locked }]
const initialState = { items: [], collections: [], loading: false };

export const fetchShopItems = createAsyncThunk('shop/list', async ({ type, collection } = {}, { rejectWithValue }) => {
  try {
    const q = [type ? `type=${type}` : '', collection ? `collection=${encodeURIComponent(collection)}` : ''].filter(Boolean).join('&');
    return await api(`/shop${q ? `?${q}` : ''}`);
  } catch (e) { return rejectWithValue(e.message); }
});

export const fetchCollections = createAsyncThunk('shop/collections', async (_, { rejectWithValue }) => {
  try { return await api('/shop/collections'); } catch (e) { return rejectWithValue(e.message); }
});

// Alış və ya müddətli əşyanı uzatma
export const buyItem = createAsyncThunk('shop/buy', async (id, { dispatch, rejectWithValue }) => {
  try {
    const r = await api(`/shop/items/${id}/buy`, { method: 'POST' });
    dispatch(fetchBalance());
    return r;
  } catch (e) { dispatch(fetchBalance()); return rejectWithValue(e.message); }
});

// POST /shop/equip { type, itemId|null }
export const equipItem = createAsyncThunk('shop/equip', async ({ type, itemId }, { dispatch, rejectWithValue }) => {
  try { const r = await api('/shop/equip', { method: 'POST', body: { type, itemId } }); dispatch(fetchProfile()); return r; }
  catch (e) { return rejectWithValue(e.message); }
});

const slice = createSlice({
  name: 'shop',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchShopItems.pending, (s) => { s.loading = true; })
      .addCase(fetchShopItems.fulfilled, (s, a) => { s.loading = false; s.items = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(fetchShopItems.rejected, (s) => { s.loading = false; })
      .addCase(fetchCollections.fulfilled, (s, a) => { s.collections = Array.isArray(a.payload) ? a.payload : []; })
      .addCase(buyItem.fulfilled, (s, a) => {
        const it = s.items.find((x) => x.id === a.meta.arg);
        if (it) { it.owned = true; it.expiresAt = a.payload.expiresAt || null; }
      })
      .addCase(equipItem.fulfilled, (s, a) => {
        const { type, itemId } = a.meta.arg;
        s.items.forEach((x) => { if (x.type === type) x.equipped = itemId != null && x.id === itemId; });
      });
  },
});

export default slice.reducer;