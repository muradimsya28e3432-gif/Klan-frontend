import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Play, X, Trash2 } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { azn, fmtDate, toQepik } from '../utils/money';
import Empty from './Empty';

const PERIOD = { daily: 'Gündəlik', weekly: 'Həftəlik', monthly: 'Aylıq', season: 'Mövsümi', once: 'Birdəfəlik' };
const iso = (local) => (local ? new Date(local).toISOString() : undefined);

// Turnirlərin yaradılması, başladılması, dayandırılması və təkrarlanan cədvəllər (PDF §9)
export default function AdminTournaments() {
  const dispatch = useDispatch();
  const list = useApi('/tournaments?limit=50');
  const schedules = useApi('/admin/tournament-schedules');
  const [f, setF] = useState({ name: '', kind: 'user', size: 8, matchMinutes: 30, prizeXp: 300, minLevel: 1, startsAt: '', prizePool: '' });
  const [s, setS] = useState({ name: '', kind: 'user', size: 8, period: 'weekly', matchMinutes: 30, registrationMinutes: 60, prizeXp: 300, firstRunAt: '' });
  const setFv = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setSv = (k) => (e) => setS((x) => ({ ...x, [k]: e.target.value }));

  const create = async () => {
    const pool = f.prizePool ? toQepik(f.prizePool) : 0;
    if (pool && !window.confirm(`${azn(pool)} mükafat fondu platforma balansından ayrılacaq. Davam edək?`)) return;
    const body = { name: f.name.trim(), kind: f.kind, size: Number(f.size), matchMinutes: Number(f.matchMinutes), prizeXp: Number(f.prizeXp), minLevel: Number(f.minLevel), ...(f.startsAt ? { startsAt: iso(f.startsAt) } : {}), ...(pool ? { prizePool: pool } : {}) };
    const r = await apiAction(dispatch, '/admin/tournaments', { method: 'POST', body }, 'Turnir yaradıldı');
    if (r.ok) { setF({ ...f, name: '', prizePool: '' }); list.reload(); }
  };
  const act = async (id, a, q) => { if (window.confirm(q)) { const r = await apiAction(dispatch, `/admin/tournaments/${id}/${a}`, { method: 'POST' }, 'Yeniləndi'); if (r.ok) list.reload(); } };
  const createSchedule = async () => {
    const body = { name: s.name.trim(), kind: s.kind, size: Number(s.size), period: s.period, matchMinutes: Number(s.matchMinutes), registrationMinutes: Number(s.registrationMinutes), prizeXp: Number(s.prizeXp), ...(s.period !== 'season' ? { firstRunAt: iso(s.firstRunAt) } : {}) };
    const r = await apiAction(dispatch, '/admin/tournament-schedules', { method: 'POST', body }, 'Cədvəl yaradıldı');
    if (r.ok) schedules.reload();
  };
  const toggleSchedule = async (x) => { const r = await apiAction(dispatch, `/admin/tournament-schedules/${x.id}`, { method: 'PATCH', body: { active: !x.active } }); if (r.ok) schedules.reload(); };
  const delSchedule = async (x) => { if (window.confirm('Cədvəl silinsin?')) { const r = await apiAction(dispatch, `/admin/tournament-schedules/${x.id}`, { method: 'DELETE' }, 'Silindi'); if (r.ok) schedules.reload(); } };

  const KindSize = ({ v, set }) => (
    <>
      <select value={v.kind} onChange={set('kind')} className="input !h-10 !text-[13px]"><option value="user">Fərdi</option><option value="clan">Klan</option></select>
      <select value={v.size} onChange={set('size')} className="input !h-10 !text-[13px]">{[4, 8, 16, 32].map((n) => <option key={n} value={n}>{n} iştirakçı</option>)}</select>
    </>
  );

  return (
    <div className="space-y-5">
      <div className="card space-y-3">
        <h3 className="title-card">Yeni turnir</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <input value={f.name} onChange={setFv('name')} maxLength={40} placeholder="Ad" className="input !h-10 !text-[13px] col-span-2" />
          <KindSize v={f} set={setFv} />
          <label className="text-[12px] text-tx3">Matç (dəq)<input type="number" value={f.matchMinutes} onChange={setFv('matchMinutes')} className="input !h-10 !text-[13px]" /></label>
          <label className="text-[12px] text-tx3">XP mükafatı<input type="number" value={f.prizeXp} onChange={setFv('prizeXp')} className="input !h-10 !text-[13px]" /></label>
          <label className="text-[12px] text-tx3">Min. səviyyə<input type="number" value={f.minLevel} onChange={setFv('minLevel')} className="input !h-10 !text-[13px]" /></label>
          <label className="text-[12px] text-tx3">Başlama (boş = əl ilə)<input type="datetime-local" value={f.startsAt} onChange={setFv('startsAt')} className="input !h-10 !text-[13px]" /></label>
          {f.kind === 'user' && <label className="text-[12px] text-tx3 col-span-2">Sabit pul fondu, AZN (istəyə bağlı)<input value={f.prizePool} onChange={setFv('prizePool')} inputMode="decimal" placeholder="0" className="input !h-10 !text-[13px]" /></label>}
        </div>
        <p className="hint">Pul fondu yalnız fərdi turnirdə; platforma balansından əvvəlcədən ayrılır (60/30/10%). Giriş haqqı yoxdur.</p>
        <button onClick={create} disabled={f.name.trim().length < 3} className="btn btn-primary btn-sm"><Plus /> Yarat</button>
      </div>

      <div className="card space-y-2">
        <h3 className="title-card mb-2">Turnirlər</h3>
        {list.loading && !list.data ? <Empty loading compact /> : (list.data || []).map((t) => (
          <div key={t.id} className="row-item flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <span><strong>{t.name}</strong> · {PERIOD[t.period] || ''} · {t.kind === 'clan' ? 'klan' : 'fərdi'} · {t.participantCount}/{t.size} · {t.status}{t.prize ? ` · ${azn(t.prize.pool)}` : ''}{t.startsAt ? ` · ${fmtDate(t.startsAt)}` : ''}</span>
            {['registration', 'running'].includes(t.status) && (
              <span className="flex gap-1.5">
                {t.status === 'registration' && <button onClick={() => act(t.id, 'start', 'Turnir indi başlasın?')} className="btn btn-green btn-sm !h-8"><Play /> Başlat</button>}
                <button onClick={() => act(t.id, 'cancel', 'Turnir ləğv edilsin? Gedən matçların hədiyyələri qaytarılacaq, fond platformaya qayıdacaq.')} className="btn btn-danger btn-sm !h-8"><X /> Ləğv</button>
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="card space-y-3">
        <h3 className="title-card">Təkrarlanan turnirlər (gündəlik / həftəlik / aylıq / mövsümi)</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <input value={s.name} onChange={setSv('name')} maxLength={24} placeholder="Ad (tarix əlavə olunur)" className="input !h-10 !text-[13px] col-span-2" />
          <KindSize v={s} set={setSv} />
          <select value={s.period} onChange={setSv('period')} className="input !h-10 !text-[13px]">{['daily', 'weekly', 'monthly', 'season'].map((p) => <option key={p} value={p}>{PERIOD[p]}</option>)}</select>
          <label className="text-[12px] text-tx3">Qeydiyyat (dəq)<input type="number" value={s.registrationMinutes} onChange={setSv('registrationMinutes')} className="input !h-10 !text-[13px]" /></label>
          <label className="text-[12px] text-tx3">Matç (dəq)<input type="number" value={s.matchMinutes} onChange={setSv('matchMinutes')} className="input !h-10 !text-[13px]" /></label>
          {s.period !== 'season' && <label className="text-[12px] text-tx3">İlk yaradılma<input type="datetime-local" value={s.firstRunAt} onChange={setSv('firstRunAt')} className="input !h-10 !text-[13px]" /></label>}
        </div>
        <button onClick={createSchedule} disabled={s.name.trim().length < 3 || (s.period !== 'season' && !s.firstRunAt)} className="btn btn-primary btn-sm"><Plus /> Cədvəl yarat</button>
        {(schedules.data || []).map((x) => (
          <div key={x.id} className="row-item flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <span><strong>{x.name}</strong> · {PERIOD[x.period]} · {x.kind} · {x.size}{x.nextRunAt ? ` · növbəti ${fmtDate(x.nextRunAt)}` : ''}</span>
            <span className="flex gap-1.5">
              <button onClick={() => toggleSchedule(x)} className={`btn btn-sm !h-8 ${x.active ? 'btn-secondary' : 'btn-green'}`}>{x.active ? 'Dayandır' : 'Aktiv et'}</button>
              <button onClick={() => delSchedule(x)} aria-label="Sil" className="btn btn-danger btn-sm !h-8 !px-2"><Trash2 /></button>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}