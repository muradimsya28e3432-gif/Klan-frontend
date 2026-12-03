import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { ShieldCheck, Smartphone, Mail, KeyRound, LogOut, Loader2, AlertTriangle, Monitor, Copy } from 'lucide-react';
import useApi from '../hooks/useApi';
import { apiAction } from '../utils/apiAction';
import { setToken } from '../redux/authSlice';
import { showToast } from '../redux/uiSlice';
import { fmtDate } from '../utils/money';

function Section({ Icon, title, children }) {
  return <section className="space-y-3"><h3 className="title-card inline-flex items-center gap-2"><Icon size={20} className="text-mint" /> {title}</h3>{children}</section>;
}

function BackupCodes({ codes, onClose }) {
  const dispatch = useDispatch();
  const copy = async () => { try { await navigator.clipboard.writeText(codes.join('\n')); dispatch(showToast({ type: 'success', text: 'Kodlar kopyalandı' })); } catch { /* keç */ } };
  return (
    <div className="card-inner !p-4 space-y-3 !border-warn/50">
      <p className="text-[14px] text-warn inline-flex items-start gap-2"><AlertTriangle size={16} className="shrink-0 mt-px" /> Ehtiyat kodları təhlükəsiz yerdə saxlayın. Yalnız İNDİ göstərilir; hər biri bir dəfə işləyir.</p>
      <div className="grid grid-cols-2 gap-2 font-mono text-[15px]">{codes.map((c) => <span key={c} className="row-item !py-1.5 text-center">{c}</span>)}</div>
      <div className="flex gap-2"><button onClick={copy} className="btn btn-secondary btn-sm"><Copy /> Kopyala</button><button onClick={onClose} className="btn btn-primary btn-sm">Saxladım</button></div>
    </div>
  );
}

// PDF §9: telefon/e-poçt təsdiqi, 2FA, şübhəli girişlər və sessiyaların (cihazların) idarəsi, şifrə dəyişmə
export default function SecurityPanel() {
  const dispatch = useDispatch();
  const { data, loading, reload } = useApi('/security');
  const [setup, setSetup] = useState(null); // { secret, otpauthUrl }
  const [code, setCode] = useState('');
  const [pass2, setPass2] = useState('');
  const [backup, setBackup] = useState(null);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [smsSent, setSmsSent] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState('');

  const run = async (key, path, opts, ok) => { setBusy(key); const r = await apiAction(dispatch, path, opts, ok); setBusy(''); return r; };
  const newToken = (t) => dispatch(setToken(t)); // köhnə tokenlər etibarsız olur; socket useRealtime-da yeni tokenlə qoşulur

  if (loading && !data) return <div className="mt-6"><Loader2 className="animate-spin text-tx3" /></div>;
  if (!data) return null;
  const v = data.verification;
  const tf = data.twoFactor;

  return (
    <div className="mt-6 text-left space-y-8">
      {data.lastLoginAt && <p className="text-[13px] text-tx3">Son giriş: {fmtDate(data.lastLoginAt)}</p>}

      <Section Icon={ShieldCheck} title="İki addımlı doğrulama (2FA)">
        {backup && <BackupCodes codes={backup} onClose={() => setBackup(null)} />}
        {tf.enabled ? (
          <div className="space-y-3">
            <p className="text-[14px] text-mint">Aktivdir · {tf.backupCodesLeft} ehtiyat kod qalıb</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} placeholder="Şifrəniz" className="input !h-11" autoComplete="current-password" />
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Tətbiqdəki kod" className="input !h-11 font-mono" inputMode="numeric" />
            </div>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy === 'bk'} onClick={async () => { const r = await run('bk', '/security/2fa/backup-codes', { method: 'POST', body: { password: pass2, code } }); if (r.ok) { setBackup(r.data.backupCodes); setCode(''); setPass2(''); reload(); } }} className="btn btn-secondary btn-sm">Yeni ehtiyat kodlar</button>
              <button disabled={busy === 'off'} onClick={async () => { if (!window.confirm('2FA söndürülsün? Hesabınız daha az qorunacaq.')) return; const r = await run('off', '/security/2fa/disable', { method: 'POST', body: { password: pass2, code } }, '2FA söndürüldü'); if (r.ok) { setCode(''); setPass2(''); reload(); } }} className="btn btn-danger btn-sm">Söndür</button>
            </div>
          </div>
        ) : setup ? (
          <div className="space-y-3">
            <p className="text-[14px] text-tx2">1) Google Authenticator / Authy tətbiqində "açarı əl ilə daxil et" seçin və aşağıdakı açarı yazın (telefonda "Tətbiqdə aç" düyməsi də işləyir). 2) Tətbiqdəki 6 rəqəmli kodu daxil edin.</p>
            {/* Açar üçüncü tərəf QR xidmətinə GÖNDƏRİLMİR (təhlükəsizlik) */}
            <p className="font-mono text-[15px] tracking-wider break-all row-item select-all">{setup.secret}</p>
            <a href={setup.otpauthUrl} className="btn btn-secondary btn-sm">Tətbiqdə aç</a>
            <div className="flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="000000" className="input !h-11 font-mono max-w-[180px]" inputMode="numeric" maxLength={6} />
              <button disabled={busy === 'on'} onClick={async () => { const r = await run('on', '/security/2fa/enable', { method: 'POST', body: { code } }, '2FA aktiv edildi'); if (r.ok) { setBackup(r.data.backupCodes); setSetup(null); setCode(''); reload(); } }} className="btn btn-green btn-sm !h-11">Təsdiqlə</button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[14px] text-tx2">Girişdə şifrədən əlavə telefonunuzdakı kod tələb olunur.</p>
            <button disabled={busy === 'setup'} onClick={async () => { const r = await run('setup', '/security/2fa/setup', { method: 'POST' }); if (r.ok) setSetup(r.data); }} className="btn btn-primary btn-sm">{busy === 'setup' && <Loader2 className="animate-spin" />} 2FA-nı qur</button>
          </div>
        )}
      </Section>

      <Section Icon={Mail} title="E-poçt və telefon təsdiqi">
        <div className="row-item space-y-2">
          <p className="text-[14px]">E-poçt: <strong>{v.email || '—'}</strong> {v.emailVerified ? <span className="badge badge-ok ml-1">təsdiqlənib</span> : v.email ? <span className="badge badge-warn ml-1">məktubdakı linkə keçin</span> : null}</p>
          {!v.emailAvailable ? <p className="hint">E-poçt təsdiqi hələ aktiv deyil.</p> : !v.emailVerified && (
            <div className="flex flex-wrap gap-2">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@nümunə.az" className="input !h-11 flex-1 min-w-[200px]" />
              <button disabled={busy === 'em'} onClick={async () => { const r = await run('em', '/security/verification/email', { method: 'POST', body: { email: email.trim() } }, 'Təsdiq məktubu göndərildi'); if (r.ok) reload(); }} className="btn btn-secondary btn-sm !h-11">Link göndər</button>
            </div>
          )}
        </div>
        <div className="row-item space-y-2">
          <p className="text-[14px] inline-flex items-center gap-2"><Smartphone size={15} /> Telefon: <strong>{v.phone || '—'}</strong> {v.phoneVerified && <span className="badge badge-ok">təsdiqlənib</span>}</p>
          {!v.smsAvailable ? <p className="hint">SMS təsdiqi hələ aktiv deyil.</p> : !v.phoneVerified && (
            <div className="flex flex-wrap gap-2">
              {!smsSent ? (
                <>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+994501234567" className="input !h-11 flex-1 min-w-[200px]" inputMode="tel" />
                  <button disabled={busy === 'ph'} onClick={async () => { const r = await run('ph', '/security/verification/phone', { method: 'POST', body: { phone: phone.trim() } }, 'SMS kodu göndərildi'); if (r.ok) setSmsSent(true); }} className="btn btn-secondary btn-sm !h-11">Kod göndər</button>
                </>
              ) : (
                <>
                  <input value={smsCode} onChange={(e) => setSmsCode(e.target.value)} placeholder="6 rəqəmli kod" className="input !h-11 max-w-[180px] font-mono" inputMode="numeric" maxLength={6} />
                  <button disabled={busy === 'pc'} onClick={async () => { const r = await run('pc', '/security/verification/phone/confirm', { method: 'POST', body: { code: smsCode.trim() } }, 'Telefon təsdiqləndi'); if (r.ok) { setSmsSent(false); reload(); } }} className="btn btn-green btn-sm !h-11">Təsdiqlə</button>
                </>
              )}
            </div>
          )}
        </div>
        <p className="hint">Təsdiqlənmiş e-poçt və ya telefon pul çıxarmaq üçün tələb oluna bilər.</p>
      </Section>

      <Section Icon={Monitor} title="Cihazlar və sessiyalar">
        <div className="space-y-2">
          {data.sessions.map((s) => (
            <div key={s.id} className={`row-item flex flex-wrap items-center justify-between gap-3 ${s.suspicious ? '!border-danger/60' : ''}`}>
              <div className="min-w-0">
                <p className="text-[14px] font-bold">{s.device} {s.current && <span className="badge badge-ok ml-1">bu cihaz</span>} {s.suspicious && <span className="badge badge-bad ml-1">yeni cihaz / IP</span>}</p>
                <p className="text-[12px] text-tx3">IP {s.ip || '—'} · giriş {fmtDate(s.createdAt)} · son aktivlik {fmtDate(s.lastSeenAt)}</p>
              </div>
              {!s.current && <button onClick={async () => { const r = await run(`s${s.id}`, `/security/sessions/${s.id}`, { method: 'DELETE' }, 'Cihazdan çıxış edildi'); if (r.ok) reload(); }} className="btn btn-secondary btn-sm"><LogOut /> Çıxart</button>}
            </div>
          ))}
        </div>
        <button onClick={async () => { if (!window.confirm('Bu cihazdan başqa bütün cihazlardan çıxılsın?')) return; const r = await run('others', '/security/sessions/revoke-others', { method: 'POST' }, (d) => `${d.revoked} cihazdan çıxış edildi`); if (r.ok) reload(); }} className="btn btn-danger btn-sm">Digər bütün cihazlardan çıx</button>
      </Section>

      <Section Icon={KeyRound} title="Şifrəni dəyiş">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input type="password" value={pw.currentPassword} onChange={(e) => setPw((x) => ({ ...x, currentPassword: e.target.value }))} placeholder="Cari şifrə" className="input !h-11" autoComplete="current-password" />
          <input type="password" value={pw.newPassword} onChange={(e) => setPw((x) => ({ ...x, newPassword: e.target.value }))} placeholder="Yeni şifrə (ən az 8 simvol)" className="input !h-11" autoComplete="new-password" />
        </div>
        <button disabled={busy === 'pw' || pw.newPassword.length < 8 || !pw.currentPassword} onClick={async () => {
          const r = await run('pw', '/users/me/password', { method: 'POST', body: pw }, 'Şifrə dəyişdirildi. Digər cihazlardan çıxış edildi');
          if (r.ok) { newToken(r.data.token); setPw({ currentPassword: '', newPassword: '' }); reload(); }
        }} className="btn btn-primary btn-sm">{busy === 'pw' && <Loader2 className="animate-spin" />} Şifrəni dəyiş</button>
      </Section>
    </div>
  );
}