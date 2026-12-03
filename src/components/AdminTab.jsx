import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Settings } from 'lucide-react';
import { fetchAdminMe } from '../redux/adminSlice';
import AdminRevenue from './AdminRevenue';
import AdminDuels from './AdminDuels';
import AdminBattles from './AdminBattles';
import AdminDisputes from './AdminDisputes';
import AdminPayouts from './AdminPayouts';
import AdminUsers from './AdminUsers';
import AdminSeasons from './AdminSeasons';
import AdminReports from './AdminReports';
import AdminClans from './AdminClans';
import AdminCatalog from './AdminCatalog';
import AdminConfig from './AdminConfig';
import AdminTournaments from './AdminTournaments';
import AdminNews from './AdminNews';
import AdminAudit from './AdminAudit';
import AdminSupport from './AdminSupport';
import AdminAbuse from './AdminAbuse';
import AdminAnalytics from './AdminAnalytics';

// PDF §9: admin rolları və səlahiyyətlərin ayrılması — hər bölmə backend səlahiyyəti ilə görünür (utils/permissions.js)
const SECTIONS = [
  { id: 'analytics', label: '📈 Göstəricilər', C: AdminAnalytics, perm: 'analytics' },
  { id: 'users', label: '👥 İstifadəçilər', C: AdminUsers, perm: 'users.view' },
  { id: 'reports', label: '🚩 Şikayətlər', C: AdminReports, perm: 'reports' },
  { id: 'abuse', label: '🤖 Saxta hesab / bot', C: AdminAbuse, perm: 'abuse' },
  { id: 'disputes', label: '⚖️ Etirazlar', C: AdminDisputes, perm: 'disputes' },
  { id: 'battles', label: '⚔️ Döyüşlər', C: AdminBattles, perm: 'disputes' },
  { id: 'duels', label: '🔥 Şəhər duelləri', C: AdminDuels, perm: 'content' },
  { id: 'tournaments', label: '🏅 Turnirlər', C: AdminTournaments, perm: 'content' },
  { id: 'clans', label: '🛡️ Klanlar', C: AdminClans, perm: 'clans.view' },
  { id: 'support', label: '🛟 Dəstək', C: AdminSupport, perm: 'support' },
  { id: 'payouts', label: '💸 Çıxarışlar', C: AdminPayouts, perm: 'finance' },
  { id: 'revenue', label: '📊 Gəlir və əməliyyatlar', C: AdminRevenue, perm: 'finance' },
  { id: 'catalog', label: '🎁 Hədiyyə / mağaza', C: AdminCatalog, perm: 'content' },
  { id: 'config', label: '🧮 Xal qaydaları', C: AdminConfig, perm: 'config' },
  { id: 'news', label: '📰 Yeniliklər', C: AdminNews, perm: 'content' },
  { id: 'seasons', label: '🏆 Mövsümlər', C: AdminSeasons, perm: 'content', adminOnly: true },
  { id: 'audit', label: '📜 Audit jurnalı', C: AdminAudit, perm: 'audit' },
];

export default function AdminTab() {
  const dispatch = useDispatch();
  const role = useSelector((s) => s.auth.user && s.auth.user.role);
  const perms = useSelector((s) => s.admin.permissions || (s.auth.user && s.auth.user.permissions));
  const [sec, setSec] = useState('');

  useEffect(() => { dispatch(fetchAdminMe()); }, [dispatch]);

  const allowed = SECTIONS.filter((s) => perms && perms[s.perm] && (!s.adminOnly || role === 'admin'));
  const active = allowed.find((s) => s.id === sec) || allowed[0];
  const Active = active ? active.C : null;

  return (
    <div className="page-wrap max-w-[1200px] flex-grow">
      <div className="flex items-center gap-4 mb-6">
        <div className="icon-tile"><Settings size={28} /></div>
        <div>
          <h2 className="title-page">{role === 'admin' ? 'Admin' : 'Moderator'} <span className="text-pink">paneli</span></h2>
          <p className="text-sub mt-1">Hər hərəkət audit jurnalına yazılır.</p>
        </div>
      </div>
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1 md:flex-wrap">
        {allowed.map((s) => <button key={s.id} onClick={() => setSec(s.id)} className={`pill shrink-0 ${active && active.id === s.id ? 'pill-on' : ''}`}>{s.label}</button>)}
      </div>
      {Active ? <Active /> : <p className="text-sub">Səlahiyyətlər yüklənir...</p>}
    </div>
  );
}