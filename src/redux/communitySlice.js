import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/client';
import { logout } from './authSlice';

// Backend: /api/community. Post: { id, author:{id,username,avatarUrl,level}, text, imageUrl, visibility,
//   reactions:{like,love,fire,haha,wow,sad}, reactionCount, commentCount, myReaction, createdAt }
const initialState = { posts: [], scope: 'all', loading: false, more: true, posting: false, comments: {} };
const PAGE = 20;

// scope: all | following. before = köhnə paylaşımlar (sonsuz siyahı)
export const fetchPosts = createAsyncThunk('community/list', async ({ scope = 'all', before } = {}, { rejectWithValue }) => {
  try { return await api(`/community/feed?scope=${scope}&limit=${PAGE}${before ? `&before=${encodeURIComponent(before)}` : ''}`); }
  catch (e) { return rejectWithValue(e.message); }
});

export const createPost = createAsyncThunk('community/create', async ({ text, imageUrl, visibility }, { rejectWithValue }) => {
  try { return await api('/community/posts', { method: 'POST', body: { text, ...(imageUrl ? { imageUrl } : {}), visibility } }); }
  catch (e) { return rejectWithValue(e.message); }
});

export const deletePost = createAsyncThunk('community/delete', async (id, { rejectWithValue }) => {
  try { await api(`/community/posts/${id}`, { method: 'DELETE' }); return id; } catch (e) { return rejectWithValue(e.message); }
});

// type: like | love | fire | haha | wow | sad | null (götür) -> { myReaction, reactions, reactionCount }
export const reactPost = createAsyncThunk('community/react', async ({ id, type }, { rejectWithValue }) => {
  try { return await api(`/community/posts/${id}/react`, { method: 'POST', body: { type } }); }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchComments = createAsyncThunk('community/comments', async (id, { rejectWithValue }) => {
  try { return { id, items: await api(`/community/posts/${id}/comments?limit=100`) }; }
  catch (e) { return rejectWithValue(e.message); }
});

export const addComment = createAsyncThunk('community/comment', async ({ id, text }, { rejectWithValue }) => {
  try { return { id, item: await api(`/community/posts/${id}/comments`, { method: 'POST', body: { text } }) }; }
  catch (e) { return rejectWithValue(e.message); }
});

export const deleteComment = createAsyncThunk('community/delComment', async ({ postId, commentId }, { rejectWithValue }) => {
  try { await api(`/community/comments/${commentId}`, { method: 'DELETE' }); return { postId, commentId }; }
  catch (e) { return rejectWithValue(e.message); }
});

const slice = createSlice({
  name: 'community',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(logout, () => initialState)
      .addCase(fetchPosts.pending, (s, a) => {
        s.loading = true;
        const scope = (a.meta.arg && a.meta.arg.scope) || 'all';
        if (!(a.meta.arg && a.meta.arg.before)) { s.posts = scope === s.scope ? s.posts : []; s.scope = scope; s.more = true; }
      })
      .addCase(fetchPosts.fulfilled, (s, a) => {
        s.loading = false;
        const items = Array.isArray(a.payload) ? a.payload : [];
        if (a.meta.arg && a.meta.arg.before) s.posts = [...s.posts, ...items.filter((p) => !s.posts.some((x) => x.id === p.id))];
        else s.posts = items;
        s.more = items.length >= PAGE;
      })
      .addCase(fetchPosts.rejected, (s) => { s.loading = false; })
      .addCase(createPost.pending, (s) => { s.posting = true; })
      .addCase(createPost.fulfilled, (s, a) => { s.posting = false; if (a.payload) s.posts.unshift(a.payload); })
      .addCase(createPost.rejected, (s) => { s.posting = false; })
      .addCase(deletePost.fulfilled, (s, a) => { s.posts = s.posts.filter((p) => p.id !== a.payload); })
      .addCase(reactPost.fulfilled, (s, a) => {
        const p = s.posts.find((x) => x.id === a.meta.arg.id);
        if (p && a.payload) Object.assign(p, a.payload);
      })
      .addCase(fetchComments.fulfilled, (s, a) => { s.comments[a.payload.id] = Array.isArray(a.payload.items) ? a.payload.items : []; })
      .addCase(addComment.fulfilled, (s, a) => {
        const { id, item } = a.payload;
        s.comments[id] = [...(s.comments[id] || []), item];
        const p = s.posts.find((x) => x.id === id);
        if (p) p.commentCount = (p.commentCount || 0) + 1;
      })
      .addCase(deleteComment.fulfilled, (s, a) => {
        const { postId, commentId } = a.payload;
        s.comments[postId] = (s.comments[postId] || []).filter((c) => c.id !== commentId);
        const p = s.posts.find((x) => x.id === postId);
        if (p) p.commentCount = Math.max(0, (p.commentCount || 0) - 1);
      });
  },
});

export default slice.reducer;