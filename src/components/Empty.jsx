import { Loader2 } from 'lucide-react';

// PDF §10 "Yüklənmə və boş hallar": nə baş verdiyini və istifadəçinin nə etməli olduğunu yazır
export default function Empty({ Icon, title, text, action, loading = false, error = '', onRetry, compact = false }) {
  if (loading) {
    return (
      <div className={`flex flex-col items-center justify-center text-center ${compact ? 'py-6' : 'card py-12'}`}>
        <Loader2 size={compact ? 28 : 44} className="animate-spin text-violet mb-3" />
        <p className="text-[14px] text-tx3">Yüklənir...</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className={`text-center ${compact ? 'py-6' : 'card py-12'}`}>
        <p className="title-card text-danger">Məlumat yüklənmədi</p>
        <p className="text-sub mt-1">{error}</p>
        {onRetry && <button onClick={onRetry} className="btn btn-secondary btn-sm mt-4">Yenidən cəhd et</button>}
      </div>
    );
  }
  return (
    <div className={`text-center ${compact ? 'py-6' : 'card py-12'}`}>
      {Icon && <Icon size={compact ? 36 : 56} className="mx-auto text-violet mb-3" />}
      {title && <p className={compact ? 'text-[15px] font-bold' : 'title-card'}>{title}</p>}
      {text && <p className="text-[13px] md:text-[14px] text-tx3 mt-1 max-w-[460px] mx-auto">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}