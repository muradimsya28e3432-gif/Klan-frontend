import { createSlice, isFulfilled, isRejected } from '@reduxjs/toolkit';

// modal: null | createClan | topUp | challenge | createGroup | report | giftConfirm ; modalProps: modala ötürülən məlumat
const OK = {
  'clans/create/fulfilled': 'Klan yaradıldı',
  'clans/leave/fulfilled': 'Klandan çıxdınız',
  'clans/accept/fulfilled': 'Oyunçu klana qəbul edildi',
  'clans/reject/fulfilled': 'İstək rədd edildi',
  'friends/send/fulfilled': 'Dostluq istəyi göndərildi',
  'friends/accept/fulfilled': 'Dost əlavə olundu',
  'friends/reject/fulfilled': 'İstək rədd edildi',
  'friends/remove/fulfilled': 'Dostluq silindi',
  'wallet/devConfirm/fulfilled': 'Balans artırıldı',
  'wallet/requestPayout/fulfilled': 'Çıxarış sorğusu göndərildi',
  'admin/createDuel/fulfilled': 'Yeni şəhər dueli yaradıldı',
  'admin/finishDuel/fulfilled': 'Duel bitirildi',
  'admin/finishBattle/fulfilled': 'Döyüş yeniləndi',
  'admin/approve/fulfilled': 'Çıxarış təsdiqləndi',
  'admin/reject/fulfilled': 'Çıxarış rədd edildi, pul qaytarıldı',
  'admin/withdraw/fulfilled': 'Gəlir çıxarıldı',
  'admin/endSeason/fulfilled': 'Mövsüm bitirildi, medallar verildi',
  'admin/resolveDispute/fulfilled': 'Etiraz üzrə qərar verildi',
  'tournaments/join/fulfilled': 'Turnirə yazıldınız',
  'tournaments/leave/fulfilled': 'Turnirdən çıxdınız',
  'community/create/fulfilled': 'Paylaşım əlavə olundu',
  'community/delete/fulfilled': 'Paylaşım silindi',
  'community/delComment/fulfilled': 'Şərh silindi',
  'shop/equip/fulfilled': 'Dəyişiklik tətbiq olundu',
  // döyüşlər
  'battles/challenge/fulfilled': 'Çağırış göndərildi. Qarşı tərəfin cavabını gözləyin (10 dəqiqə)',
  'battles/confirm/fulfilled': 'Nəticəni təsdiqlədiniz',
  'battles/dispute/fulfilled': 'Etiraz göndərildi. Admin baxana qədər mükafatlar dayandırılır',
  // klan profili
  'clanProfile/settings/fulfilled': 'Klan parametrləri yadda saxlanıldı',
  'clanProfile/role/fulfilled': 'Rol dəyişdirildi',
  'clanProfile/kick/fulfilled': 'Üzv klandan çıxarıldı',
  'clanProfile/transfer/fulfilled': 'Liderlik ötürüldü',
  'clanProfile/invite/fulfilled': 'Yeni dəvət kodu yaradıldı',
  'clanProfile/revokeInvite/fulfilled': 'Dəvət kodu ləğv edildi',
  'clanProfile/joinByCode/fulfilled': 'Klana qoşuldunuz',
  'clanProfile/postAnn/fulfilled': 'Elan yerləşdirildi',
  'clanProfile/delAnn/fulfilled': 'Elan silindi',
  'chat/createGroup/fulfilled': 'Qrup yaradıldı',
  'chat/delete/fulfilled': 'Mesaj silindi',
  'notifications/saveSettings/fulfilled': 'Bildiriş parametrləri yadda saxlanıldı',
};
const CLOSE_MODAL = ['clans/create/fulfilled', 'wallet/devConfirm/fulfilled', 'chat/createGroup/fulfilled', 'battles/challenge/fulfilled'];
// arxa plan sorğularında xəta bildirişi göstərilmir (ekranda öz boş/xəta halı var)
const SILENT = [
  'auth/', 'progress/', 'friends/list', 'friends/incoming', 'clanHub/', 'notifications/list', 'notifications/counts', 'notifications/settings',
  'tournaments/list', 'tournaments/one', 'community/list', 'community/comments', 'shop/list', 'shop/collections',
  'battles/list', 'battles/one', 'battles/incoming', 'battles/mine',
  'clanProfile/profile', 'clanProfile/members', 'clanProfile/announcements', 'clanProfile/battles', 'clanProfile/history', 'clanProfile/tournaments',
  'chat/unread', 'chat/conversations', 'chat/loadGroups', 'admin/me',
];

const message = (a) => {
  if (a.type === 'duel/sendGift/fulfilled') return `${a.payload.gift.name} göndərildi`;
  if (a.type === 'admin/ban/fulfilled') return a.payload.isBanned ? 'İstifadəçi bloklandı' : 'Blok götürüldü';
  if (a.type === 'clans/join/fulfilled') return a.payload && a.payload.joined ? 'Klana qoşuldunuz' : 'İstək göndərildi. Klan rəhbərliyinin cavabını gözləyin';
  if (a.type === 'shop/buy/fulfilled') return a.payload && a.payload.renewed ? 'Müddət uzadıldı' : 'Məhsul alındı';
  if (a.type === 'battles/respond/fulfilled') {
    const act = a.meta.arg.action;
    return act === 'accept' ? 'Çağırış qəbul edildi, döyüş başladı' : act === 'decline' ? 'Çağırış rədd edildi' : 'Çağırış geri götürüldü';
  }
  return OK[a.type];
};

const slice = createSlice({
  name: 'ui',
  initialState: { tab: 'home', modal: null, modalProps: null, toast: null },
  reducers: {
    setTab: (s, a) => { s.tab = a.payload; },
    // openModal('topUp') və ya openModal({ name: 'challenge', props: { type:'user', targetId, name } })
    openModal: (s, a) => {
      if (a.payload && typeof a.payload === 'object') { s.modal = a.payload.name; s.modalProps = a.payload.props || null; }
      else { s.modal = a.payload; s.modalProps = null; }
    },
    closeModal: (s) => { s.modal = null; s.modalProps = null; },
    showToast: (s, a) => { s.toast = { id: Date.now(), ...a.payload }; }, // { type, text }
    clearToast: (s) => { s.toast = null; },
  },
  extraReducers: (b) => {
    b.addMatcher(isFulfilled, (s, a) => {
      const text = message(a);
      if (text) s.toast = { id: Date.now(), type: 'success', text };
      if (CLOSE_MODAL.includes(a.type)) { s.modal = null; s.modalProps = null; }
    })
      .addMatcher((a) => isRejected(a) && typeof a.payload === 'string' && !SILENT.some((p) => a.type.startsWith(p)), (s, a) => {
        s.toast = { id: Date.now(), type: 'error', text: a.payload };
      });
  },
});

export const { setTab, openModal, closeModal, showToast, clearToast } = slice.actions;
export default slice.reducer;