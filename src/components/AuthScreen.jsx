import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { User, Lock, Eye, EyeOff, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { authenticate, verifyTwoFactor, cancelTwoFactor, clearAuthError } from '../redux/authSlice';

// 2-ci addım (PDF §9: 2FA): tətbiqdəki 6 rəqəmli kod və ya ehtiyat kod (ABCD-EFGH)
function TwoFactorStep() {
  const dispatch = useDispatch();
  const { loading, error } = useSelector((s) => s.auth);
  const [code, setCode] = useState('');
  const submit = (e) => { e.preventDefault(); if (code.trim().length >= 6) dispatch(verifyTwoFactor(code.trim())); };

  return (
    <form onSubmit={submit} className="space-y-5 text-left">
      <div className="text-center">
        <ShieldCheck size={48} className="mx-auto text-mint mb-3" />
        <p className="title-card">İki addımlı doğrulama</p>
        <p className="text-[14px] text-tx2 mt-1">Authenticator tətbiqindəki 6 rəqəmli kodu və ya ehtiyat kodu yazın.</p>
      </div>
      <input className={`input input-lg text-center font-mono tracking-[.4em] text-[22px] ${error ? 'input-error' : ''}`} value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())} inputMode="text" autoComplete="one-time-code" autoFocus maxLength={12} placeholder="000000" />
      {error && <p className="field-error">{error}</p>}
      <button disabled={loading || code.trim().length < 6} className="btn btn-primary btn-lg w-full">
        {loading ? <Loader2 className="animate-spin" /> : <ShieldCheck />} Təsdiqlə
      </button>
      <button type="button" onClick={() => dispatch(cancelTwoFactor())} className="w-full text-center text-[14px] text-tx2 hover:text-white">Geri qayıt</button>
    </form>
  );
}

export default function AuthScreen() {
  const dispatch = useDispatch();
  const { loading, error, twoFactor } = useSelector((s) => s.auth);
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [localErr, setLocalErr] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const u = username.trim();
    if (!/^[\p{L}0-9_]{3,20}$/u.test(u)) { setLocalErr('İstifadəçi adı 3-20 simvol: hərf, rəqəm və _'); return; }
    if (password.length < 8) { setLocalErr('Şifrə ən az 8 simvol olmalıdır'); return; }
    setLocalErr('');
    dispatch(authenticate({ mode, username: u, password }));
  };
  const toggle = () => { dispatch(clearAuthError()); setLocalErr(''); setMode(mode === 'login' ? 'register' : 'login'); };
  const err = localErr || error;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-bg">
      <div className="min-h-full flex items-center justify-center p-4 sm:p-6">
        <div className="card card-glow modal-card w-full max-w-[560px] p-6 sm:p-10 rounded-[24px] text-center">
          <h1 className="text-[38px] sm:text-[46px] font-extrabold tracking-tight leading-none text-pink mb-3">KLAN<span className="text-white">.AZ</span></h1>
          <p className="text-[14px] sm:text-[16px] text-tx2 mb-8">Klanlar, döyüşlər və reytinq — sosial rəqabət platforması</p>

          {twoFactor ? <TwoFactorStep /> : (
            <form onSubmit={submit} className="space-y-5 text-left">
              <div>
                <label htmlFor="auth-user" className="flex items-center gap-2 text-[14px] font-medium text-tx2 mb-2"><User size={18} /> İstifadəçi adı</label>
                <div className="input-wrap">
                  <User className="lead" />
                  <input id="auth-user" className="input input-lg" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Məsələn: Nicat_Baku" maxLength={20} autoComplete="username" />
                </div>
              </div>
              <div>
                <label htmlFor="auth-pass" className="flex items-center gap-2 text-[14px] font-medium text-tx2 mb-2"><Lock size={18} /> Şifrə</label>
                <div className="input-wrap">
                  <Lock className="lead" />
                  <input id="auth-pass" className={`input input-lg pr-14 ${err ? 'input-error' : ''}`} type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Ən az 8 simvol" maxLength={72} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                  <button type="button" className="trail" onClick={() => setShow(!show)} aria-label={show ? 'Şifrəni gizlət' : 'Şifrəni göstər'}>
                    {show ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {err && <p className="field-error">{err}</p>}
              </div>

              <button disabled={loading} className="btn btn-primary btn-lg w-full text-[18px]">
                {loading ? <><Loader2 className="animate-spin" /> Gözləyin...</> : <>{mode === 'login' ? 'Daxil ol' : 'Qeydiyyatdan keç'} <ArrowRight /></>}
              </button>
              {mode === 'register' && <p className="hint text-center">Qeydiyyatdan keçməklə platformanın qaydalarını qəbul edirsiniz. Ödəniş funksiyaları yalnız 18 yaşdan yuxarı istifadəçilər üçündür.</p>}

              <p className="text-center text-[15px] text-tx2 pt-4 border-t border-line">
                {mode === 'login' ? 'Hesabınız yoxdur? ' : 'Artıq hesabınız var? '}
                <button type="button" onClick={toggle} className="text-pink font-semibold hover:brightness-125 transition">
                  {mode === 'login' ? 'Qeydiyyatdan keçin' : 'Daxil olun'}
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}