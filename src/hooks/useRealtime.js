import { useEffect } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { connectSocket, disconnectSocket, getSocket } from '../api/socket';
import { duelUpdated } from '../redux/duelSlice';
import { addMessage, messageRemoved, loadUnread, loadGroups } from '../redux/chatSlice';
import { fetchBalance } from '../redux/walletSlice';
import { addIncoming, fetchClans, fetchMyRequests } from '../redux/clansSlice';
import { addFriendIncoming, fetchFriends, fetchFriendRequests } from '../redux/friendsSlice';
import { fetchProfile } from '../redux/usersSlice';
import { fetchProgress } from '../redux/progressSlice';
import { battleUpdated, challengeReceived, fetchBattleIncoming, fetchMyBattles } from '../redux/battlesSlice';
import { notificationPushed, unreadSet, fetchNotificationCounts } from '../redux/notificationsSlice';
import { showToast } from '../redux/uiSlice';
import { markRejectedSeen } from '../utils/seenRequests';
import { logout } from '../redux/authSlice';

// Socket bağlantısı: token olanda qoşulur, çıxışda bağlanır.
// Bildiriş toastları backend-in "notification:new" hadisəsindən gəlir — istifadəçinin bildiriş parametrləri SERVERDƏ nəzərə alınır.
export default function useRealtime(token) {
  const dispatch = useDispatch();
  const store = useStore();
  const duelId = useSelector((s) => s.duel.duel && s.duel.duel.id);

  useEffect(() => {
    if (!token) return undefined;
    const s = connectSocket(token);
    const join = () => {
      const st = store.getState();
      const id = st.duel.duel?.id;
      if (id) s.emit('duel:join', id);
      const cur = st.battles.current?.id;
      if (cur) s.emit('duel:join', String(cur)); // açıq döyüş ekranı
      s.emit('clan:join'); // klan otağı (klan çatı)
      s.emit('group:sync'); // qrup otaqları
    };
    s.on('connect', join);
    dispatch(fetchNotificationCounts());
    dispatch(loadUnread());
    dispatch(fetchBattleIncoming());

    // --- Döyüşlər (bütün növlər eyni "duel:*" hadisələri ilə yenilənir) ---
    s.on('duel:update', (d) => { dispatch(duelUpdated(d)); dispatch(battleUpdated(d)); });
    s.on('duel:ended', (d) => { dispatch(duelUpdated(d)); dispatch(battleUpdated(d)); });
    s.on('duel:finished', (d) => { dispatch(duelUpdated(d)); dispatch(battleUpdated(d)); dispatch(fetchBalance()); dispatch(fetchProgress()); });
    s.on('battle:challenge', (d) => dispatch(challengeReceived(d)));
    ['battle:accepted', 'battle:declined', 'battle:cancelled', 'battle:started', 'battle:finished', 'battle:review'].forEach((ev) => {
      s.on(ev, (d) => { if (d && d.id) dispatch(battleUpdated(d)); dispatch(fetchMyBattles()); dispatch(fetchBattleIncoming()); });
    });

    // --- Çat ---
    s.on('chat:message', (m) => {
      dispatch(addMessage({ message: m, meId: store.getState().auth.user?.id }));
      dispatch(loadUnread());
    });
    s.on('chat:deleted', (d) => dispatch(messageRemoved(d)));
    s.on('group:added', () => { dispatch(loadGroups()); s.emit('group:sync'); });
    s.on('group:removed', () => { dispatch(loadGroups()); s.emit('group:sync'); });

    // --- Bildiriş mərkəzi ---
    s.on('notification:new', ({ notification, unread }) => {
      dispatch(notificationPushed({ notification, unread }));
      if (!notification) return;
      const st = store.getState();
      // açıq olan şəxsi söhbətdən gələn mesaj üçün toast göstərmə
      const openWith = st.chat.mode === 'private' && st.chat.target?.id;
      if (notification.category === 'message' && openWith && String(notification.data?.userId) === String(openWith)) return;
      dispatch(showToast({ type: notification.category === 'security' ? 'error' : 'success', text: notification.title }));
      if (['transaction', 'gift'].includes(notification.category)) dispatch(fetchBalance());
    });
    s.on('notification:read', ({ unread }) => dispatch(unreadSet(unread)));

    // --- Klan ---
    s.on('clan:request', (r) => dispatch(addIncoming(r)));
    s.on('clan:accepted', () => { dispatch(fetchProfile()); dispatch(fetchClans()); dispatch(fetchMyRequests()); s.emit('clan:join'); });
    s.on('clan:rejected', () => {
      dispatch(fetchMyRequests()).then((r) => { if (fetchMyRequests.fulfilled.match(r)) markRejectedSeen(r.payload); });
    });
    s.on('clan:kicked', () => { dispatch(fetchProfile()); s.emit('clan:join'); });

    // --- Dostluq ---
    s.on('friend:request', (r) => dispatch(addFriendIncoming(r)));
    s.on('friend:accepted', () => { dispatch(fetchFriends()); dispatch(fetchFriendRequests()); });

    // --- Səviyyə / hədiyyə ---
    s.on('level:up', () => dispatch(fetchProgress()));
    s.on('gift:received', () => dispatch(fetchProfile()));

    s.on('connect_error', (e) => { if (/Giriş/.test(e.message)) dispatch(logout()); });
    return () => disconnectSocket();
  }, [token, dispatch, store]);

  useEffect(() => { if (duelId) getSocket()?.emit('duel:join', duelId); }, [duelId]);
}