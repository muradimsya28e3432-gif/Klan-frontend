import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Users, Check, Loader2 } from 'lucide-react';
import { createGroup } from '../redux/chatSlice';
import { fetchFriends } from '../redux/friendsSlice';
import { closeModal, showToast } from '../redux/uiSlice';
import { initial } from '../utils/money';

// Qrup çatı: ad + dostlardan üzvlər (yaradılandan sonra modal avtomatik bağlanır)
export default function CreateGroupModal() {
  const dispatch = useDispatch();
  const friends = useSelector((s) => s.friends.list);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { dispatch(fetchFriends()); }, [dispatch]);

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const submit = async () => {
    if (name.trim().length < 3) { dispatch(showToast({ type: 'error', text: 'Qrup adı ən az 3 simvol olmalıdır' })); return; }
    if (picked.length === 0) { dispatch(showToast({ type: 'error', text: 'Ən az bir dost seçin' })); return; }
    setBusy(true);
    await dispatch(createGroup({ name: name.trim(), members: picked }));
    setBusy(false);
  };

  return (
    <div className="modal-overlay">
      <div className="card card-glow modal-card max-w-[480px] w-full !p-6 md:!p-7 max-h-[92vh] flex flex-col">
        <h3 className="title-card inline-flex items-center gap-2 mb-5 text-pink"><Users size={22} /> Yeni qrup</h3>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Qrupun adı" className="input mb-4" />

        <p className="text-[13px] font-semibold text-tx2 mb-2">Üzvlər ({picked.length})</p>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 mb-5 pr-1 max-h-[300px]">
          {friends.length === 0 ? (
            <p className="text-[14px] text-tx3">Hələ dostunuz yoxdur. Əvvəl Axtarışdan dost əlavə edin.</p>
          ) : friends.map((u) => {
            const on = picked.includes(u.id);
            return (
              <button key={u.id} onClick={() => toggle(u.id)} className={`row-item w-full flex items-center justify-between gap-3 text-left transition ${on ? '!border-mint' : ''}`}>
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-pink border-2 border-pink2 font-bold flex items-center justify-center shrink-0">{initial(u.username)}</span>
                  <span className="text-[15px] font-bold truncate">{u.username}</span>
                </span>
                {on && <Check size={18} className="text-mint shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="flex gap-3">
          <button onClick={() => dispatch(closeModal())} className="btn btn-secondary w-full">Ləğv et</button>
          <button onClick={submit} disabled={busy} className="btn btn-primary !h-[44px] w-full">{busy && <Loader2 className="animate-spin" />} Qrup yarat</button>
        </div>
      </div>
    </div>
  );
}