import { useState } from 'react';
import { Wrench } from 'lucide-react';

export function TradeImage({
  src,
  alt,
  fallbackTitle,
  className = 'w-full h-full object-cover',
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 flex flex-col items-center justify-center p-6 text-center text-slate-200">
        <Wrench className="w-8 h-8 text-blue-400 mb-3" aria-hidden="true" />
        <p className="font-display text-sm font-semibold tracking-tight">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
