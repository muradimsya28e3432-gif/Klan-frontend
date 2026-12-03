import { useSelector } from 'react-redux';
import useApi from '../hooks/useApi';
import { azn, fmtDate } from '../utils/money';
import Empty from './Empty';

const pct = (v) => (v == null ? '—' : `${v}%`);

function Card({ label, value, sub }) {
  return <div className="card-inner !p-4"><p className="text-[12px] text-tx2">{label}</p><p className="text-[22px] font-extrabold">{value}</p>{sub && <p className="text-[11px] text-tx3">{sub}</p>}</div>;
}

// Göstəricilər (PDF §13): DAU, MAU, 7/30 günlük geri dönüş, aktiv klanlar, döyüş iştirakı, şikayət həlli, ödəniş uğuru + server sağlamlığı
export default function AdminAnalytics() {
  const perms = useSelector((s) => s.admin.permissions) || {};
  const { data: o, loading } = useApi('/admin/analytics');
  const daily = useApi('/admin/analytics/daily?days=30');
  const health = useApi(perms.system ? '/admin/system/health' : null);
  const errors = useApi(perms.system ? '/admin/system/errors?limit=10' : null);
  if (loading && !o) return <Empty loading />;
  if (!o) return null;
  const max = Math.max(1, ...((daily.data || []).map((d) => d.dau)));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card label="DAU (bu gün)" value={o.dau} sub={`Stickiness DAU/MAU: ${pct(o.stickiness)}`} />
        <Card label="WAU / MAU" value={`${o.wau} / ${o.mau}`} />
        <Card label="7 günlük geri dönüş" value={pct(o.retention.d7.rate)} sub={`${o.retention.d7.retained}/${o.retention.d7.cohort}`} />
        <Card label="30 günlük geri dönüş" value={pct(o.retention.d30.rate)} sub={`${o.retention.d30.retained}/${o.retention.d30.cohort}`} />
        <Card label="İstifadəçilər" value={o.users.total} sub={`+${o.users.new7d} son 7 gün`} />
        <Card label="Aktiv klanlar (7 gün)" value={`${o.clans.active7d} / ${o.clans.total}`} />
        <Card label="Döyüşlər (7 gün)" value={`${o.battles.finished7d} / ${o.battles.started7d}`} sub={`Tamamlanma ${pct(o.battles.completionRate)} · iştirak ${pct(o.battles.participationRate)}`} />
        <Card label="Turnirlər (7 gün)" value={`${o.battles.tournamentsFinished7d} / ${o.battles.tournamentsStarted7d}`} sub="bitən / başlayan" />
        <Card label="Şikayət həlli (orta)" value={o.reports.avgResolutionHours == null ? '—' : `${o.reports.avgResolutionHours} saat`} sub={`${o.reports.open} açıq · ${o.reports.resolved30d} həll (30 gün)`} />
        <Card label="Ödəniş uğuru (30 gün)" value={pct(o.payments.successRate)} sub={`${o.payments.paid30d} uğurlu · ${o.payments.failed30d} uğursuz`} />
      </div>

      {daily.data && (
        <div className="card">
          <p className="title-card mb-3">Gündəlik aktivlik (30 gün)</p>
          <div className="flex items-end gap-1 h-[140px]" role="img" aria-label="Gündəlik aktiv istifadəçilər">
            {daily.data.map((d) => <div key={d.day} title={`${d.day}: ${d.dau} aktiv, ${d.registrations} qeydiyyat, ${d.gifts} hədiyyə (${azn(d.giftAmount)})`} className="flex-1 bg-gradient-to-t from-violet to-pink rounded-t" style={{ height: `${(d.dau / max) * 100}%`, minHeight: 2 }} />)}
          </div>
          <p className="hint mt-2">Sütunun üzərinə gətirin: aktiv, qeydiyyat, hədiyyə.</p>
        </div>
      )}

      {health.data && (
        <div className="card space-y-3">
          <p className="title-card">Server sağlamlığı <span className={`badge ${health.data.status === 'ok' ? 'badge-ok' : 'badge-bad'}`}>{health.data.status}</span></p>
          <p className="text-[13px] text-tx2">İşləmə: {Math.round(health.data.uptimeSec / 3600)} saat · baza {health.data.db.state} ({health.data.db.pingMs ?? '—'} ms) · yaddaş {health.data.memoryMb.heapUsed}/{health.data.memoryMb.rss} MB · 5xx: {health.data.requests.errors5xx} ({health.data.requests.errorRate}%) · son 1 saatda xəta: {health.data.errorsLastHour}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] min-w-[520px]"><thead><tr className="text-left text-tx3"><th className="p-1.5">Marşrut</th><th className="p-1.5">Sorğu</th><th className="p-1.5">Orta ms</th><th className="p-1.5">Maks ms</th><th className="p-1.5">5xx</th></tr></thead>
              <tbody>{health.data.routes.slice(0, 12).map((r) => <tr key={r.route} className="border-t border-line"><td className="p-1.5 font-mono">{r.route}</td><td className="p-1.5">{r.count}</td><td className="p-1.5">{r.avgMs}</td><td className="p-1.5">{r.maxMs}</td><td className="p-1.5">{r.errors}</td></tr>)}</tbody>
            </table>
          </div>
          {errors.data && errors.data.items.length > 0 && (
            <div className="space-y-1">
              <p className="text-[13px] font-bold">Son server xətaları</p>
              {errors.data.items.map((e) => <p key={e.id} className="text-[12px] text-tx2 font-mono break-all">{fmtDate(e.createdAt)} · {e.method} {e.path} · {e.message}</p>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}