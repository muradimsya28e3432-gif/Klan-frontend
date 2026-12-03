import { useState } from 'react';
import { Info, ChevronDown } from 'lucide-react';
import { azn } from '../utils/money';

// PDF §10 "Döyüş fondu": mənbəyi, qaydası, cari məbləği və istifadə təyinatı. fund = battle.rules.fund (backend)
export default function FundInfo({ fund, pool }) {
  const [open, setOpen] = useState(false);
  const current = fund ? fund.current : pool;
  return (
    <div className="card-inner !p-4">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between gap-3 text-left" aria-expanded={open}>
        <span className="inline-flex items-center gap-2 text-[14px]"><Info size={16} className="text-cyan" /> Döyüş fondu: <strong className="text-mint">{azn(current || 0)}</strong></span>
        <ChevronDown size={18} className={`text-tx3 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && fund && (
        <dl className="mt-3 space-y-2 text-[13px]">
          <div><dt className="text-tx3">Mənbəyi</dt><dd className="text-tx2">{fund.source}</dd></div>
          <div><dt className="text-tx3">Qaydası</dt><dd className="text-tx2">{fund.rule}</dd></div>
          <div><dt className="text-tx3">İstifadə təyinatı</dt><dd className="text-tx2">{fund.usage}</dd></div>
          {fund.refundOnVoid && <div><dt className="text-tx3">Ləğv olunarsa</dt><dd className="text-tx2">Bütün hədiyyələr göndərənlərə qaytarılır.</dd></div>}
        </dl>
      )}
    </div>
  );
}