import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Shield, Plus, Crown, Users, Clock, Loader2, LogOut, ArrowRight, X } from 'lucide-react';
import { fetchClans, fetchMyRequests, joinClan, leaveClan } from '../redux/clansSlice';
import { openModal } from '../redux/uiSlice';
import { api } from '../api/client';
import { JOIN_POLICY } from '../utils/clan';
import ClanHubPanel from './ClanHubPanel';
import JoinClanByCode from './JoinClanByCode';
import Avatar from './Avatar';
import Empty from './Empty';

export default function ClansTab() {
  const dispatch = useDispatch();
  const { list, loading, sent } = useSelector((s) => s.clans);
  const myClan = useSelector((s) => s.users.me && s.users.me.clan);

  useEffect(() => { dispatch(fetchClans()); dispatch(fetchMyRequests()); }, [dispatch]);

  const pendingReq = sent.filter((r) => r.status === 'pending');
  const pending = new Set(pendingReq.map((r) => r.clanName));
  const [busy, setBusy] = useState(null);

  const leave = () => { if (window.confirm('Klandan çıxmaq istəyirsiniz? Lider yalnız klanda tək qalanda çıxa bilər (əvvəl liderliyi ötürün).')) dispatch(leaveClan()); };
  const cancelReq = async (r) => {
    setBusy(r.id);
    try { await api(`/clans/requests/${r.id}`, { method: 'DELETE' }); dispatch(fetchMyRequests()); } catch { /* bildiriş uiSlice-də yoxdur, siyahı təzələnir */ dispatch(fetchMyRequests()); }
    setBusy(null);
  };

  return (
    <div className="page-wrap flex-grow">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="icon-tile"><Shield size={28} /></div>
          <div>
            <h2 className="title-page text-pink">Klanlar mərkəzi</h2>
            <p className="text-sub mt-1">Klan yarat, qoşul, idarə et və klan reytinqində yarış.</p>
          </div>
        </div>
        {!myClan && <button onClick={() => dispatch(openModal('createClan'))} className="btn btn-primary"><Plus /> Yeni klan yarat</button>}
      </div>

      {!myClan && <JoinClanByCode />}
      <ClanHubPanel />

      {!myClan && pendingReq.length > 0 && (
        <div className="card mb-5">
          <h3 className="title-card mb-3">Göndərdiyim müraciətlər</h3>
          <div className="space-y-2">
            {pendingReq.map((r) => (
              <div key={r.id} className="row-item flex items-center justify-between gap-3 text-[14px]">
                <span><Clock size={14} className="inline mr-1.5 text-warn" />{r.clanName} — cavab gözləyir</span>
                <button disabled={busy === r.id} onClick={() => cancelReq(r)} className="btn btn-secondary btn-sm"><X /> Geri götür</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && list.length === 0 && <Empty loading />}
      {!loading && list.length === 0 && <Empty Icon={Shield} title="Hələ klan yoxdur" text="İlk klanı siz yaradın və dostlarınızı dəvət edin." />}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {list.map((c) => {
          const mine = myClan && String(myClan.id) === String(c.id);
          const [policy] = JOIN_POLICY[c.joinPolicy] || ['Müraciətlə'];
          return (
            <div key={c.id} className={`card card-hover ${mine ? 'card-glow' : ''}`}>
              <Link to={`/klans/${c.id}`} className="flex items-center gap-4 mb-4 group">
                <Avatar name={c.name} url={c.logoUrl} size={76} square />
                <div className="min-w-0">
                  <p className="text-[20px] font-bold truncate group-hover:underline">{c.name}</p>
                  <p className="text-[13px] text-tx3 inline-flex items-center gap-2">{c.publicId || '—'} · Səviyyə {c.level} <ArrowRight size={14} /></p>
                </div>
              </Link>
              {c.description && <p className="text-[13px] text-tx2 mb-3 line-clamp-2">{c.description}</p>}
              <p className="text-[14px] text-tx2 flex flex-wrap items-center gap-x-4 gap-y-1 mb-4">
                <span className="inline-flex items-center gap-1.5"><Crown size={16} className="text-warn" /> {c.leader || '—'}</span>
                <span className="inline-flex items-center gap-1.5"><Users size={16} className="text-cyan" /> {c.memberCount} üzv</span>
                <span className="badge badge-neutral">{policy}</span>
              </p>

              {mine ? (
                <button onClick={leave} className="btn btn-secondary w-full"><LogOut /> Klandan çıx</button>
              ) : myClan ? (
                <button disabled className="btn btn-secondary w-full">Artıq klandasınız</button>
              ) : pending.has(c.name) ? (
                <button disabled className="btn btn-secondary w-full"><Clock /> Müraciət göndərilib</button>
              ) : c.joinPolicy === 'closed' ? (
                <Link to={`/klans/${c.id}`} className="btn btn-secondary w-full">Yalnız dəvət kodu ilə</Link>
              ) : (
                <button onClick={() => dispatch(joinClan(c.id))} className="btn btn-primary w-full">{c.joinPolicy === 'open' ? 'Klana qoşul' : 'Müraciət et'}</button>
              )}
            </div>
          );
        })}
      </div>
      {loading && list.length > 0 && <Loader2 className="animate-spin text-tx3 mt-4" />}
    </div>
  );
}