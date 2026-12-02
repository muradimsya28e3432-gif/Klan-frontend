import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Swords, Loader2 } from 'lucide-react';
import { createBattle } from '../redux/battlesSlice';
import { closeModal, showToast } from '../redux/uiSlice';
import { FORMATS, NAMED_SIDES, SCORING } from '../utils/battle';

const err = (dispatch, text) => dispatch(showToast({ type: 'error', text }));

// Yeni döyüş: format, qaydalar, xal hesablanması, vaxt və qalibin müəyyənləşməsi əvvəlcədən yazılır
export default function CreateBattleModal() {
  const dispatch = useDispatch();
  const [format, setFormat] = useState('1v1');
  const [title, setTitle] = useState('');
  const [sideA, setSideA] = useState('');
  const [sideB, setSideB] = useState('');
  const [rules, setRules] = useState('');
  const [scoring, setScoring] = useState('points');
  const [winnerRule, setWinnerRule] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [busy, setBusy] = useState(false);

  const named = NAMED_SIDES.includes(format);

  const submit = async () => {
    if (title.trim().length < 3) return err(dispatch, 'Başlıq ən az 3 simvol olmalıdır');
    if (named && (sideA.trim().length < 2 || sideB.trim().length < 2)) return err(dispatch, 'Hər iki tərəfin adını yazın');
    if (named && sideA.trim().toLowerCase() === sideB.trim().toLowerCase()) return err(dispatch, 'Tərəflərin adları fərqli olmalıdır');
    if (rules.trim().length < 10) return err(dispatch, 'Qaydaları ən az 10 simvolla yazın');
    if (winnerRule.trim().length < 5) return err(dispatch, 'Qalibin müəyyənləşmə qaydasını yazın');
    if (!startsAt || !endsAt) return err(dispatch, 'Başlama və bitmə vaxtını seçin');
    const s = new Date(startsAt).getTime();
    const e = new Date(endsAt).getTime();
    if (e <= s) return err(dispatch, 'Bitmə vaxtı başlamadan sonra olmalıdır');

    setBusy(true);
    const res = await dispatch(createBattle({
      format,
      title: title.trim(),
      rules: rules.trim(),
      scoring,
      winnerRule: winnerRule.trim(),
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      ...(named ? { teams: [sideA.trim(), sideB.trim()] } : {}),
    }));
    setBusy(false);
    if (createBattle.fulfilled.match(res)) dispatch(closeModal());
  };

  return (
    <div className="modal-overlay">
      <div className="card card-glow modal-card max-w-[560px] w-full !p-6 md:!p-7 max-h-[92vh] overflow-y-auto">
        <h3 className="title-card inline-flex items-center gap-2 mb-5 text-pink"><Swords size={22} /> Yeni döyüş</h3>

        <p className="text-[13px] font-semibold text-tx2 mb-2">Format</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {Object.entries(FORMATS).map(([v, l]) => (
            <button key={v} onClick={() => setFormat(v)} className={`pill !h-9 !text-[13px] ${format === v ? 'pill-on' : ''}`}>{l}</button>
          ))}
        </div>

        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="Döyüşün adı" className="input mb-3" />

        {named && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <input value={sideA} onChange={(e) => setSideA(e.target.value)} maxLength={30} placeholder={format === 'city' ? '1-ci şəhər (məs: Bakı)' : '1-ci klan'} className="input" />
            <input value={sideB} onChange={(e) => setSideB(e.target.value)} maxLength={30} placeholder={format === 'city' ? '2-ci şəhər (məs: Gəncə)' : '2-ci klan'} className="input" />
          </div>
        )}

        <textarea value={rules} onChange={(e) => setRules(e.target.value)} maxLength={800} placeholder="Döyüşün qaydaları və iştirak şərtləri" className="input !h-28 py-3 resize-none mb-3" />

        <p className="text-[13px] font-semibold text-tx2 mb-2">Xal necə hesablanır</p>
        <div className="space-y-2 mb-3">
          {Object.entries(SCORING).map(([v, l]) => (
            <button key={v} onClick={() => setScoring(v)} className={`row-item w-full text-left text-[14px] transition ${scoring === v ? '!border-pink text-white' : 'text-tx2'}`}>{l}</button>
          ))}
        </div>

        <input value={winnerRule} onChange={(e) => setWinnerRule(e.target.value)} maxLength={200} placeholder="Bərabərlik olarsa qalib kim olur? (məs: ilk xal toplayan)" className="input mb-3" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
          <label className="text-[13px] text-tx2">Başlayır
            <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="input mt-1" />
          </label>
          <label className="text-[13px] text-tx2">Bitir
            <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="input mt-1" />
          </label>
        </div>
        <p className="hint mb-5">Nəticə yalnız qaydalara əsasən müəyyən edilir və admin tərəfindən təsdiqlənir. Təsadüfi nəticəyə əsaslanan mərc yoxdur.</p>

        <div className="flex gap-3">
          <button onClick={() => dispatch(closeModal())} className="btn btn-secondary w-full">Ləğv et</button>
          <button onClick={submit} disabled={busy} className="btn btn-primary !h-[44px] w-full">{busy && <Loader2 className="animate-spin" />} Döyüşü yarat</button>
        </div>
      </div>
    </div>
  );
}