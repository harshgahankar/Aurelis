import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** Native modal dialog: focus trap, Escape and backdrop come from the browser. */
export default function Dialog({ title, onClose, children, wide = false }) {
  const ref = useRef();
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} data-lenis-prevent aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()} className={`w-[calc(100vw-2rem)] ${wide ? 'max-w-6xl' : 'max-w-lg'} max-h-[calc(100dvh-2rem)] overflow-auto rounded-[3px] border border-line bg-carbon p-0 text-ivory`}>
      <div className="p-6 sm:p-9">
        <div className="mb-6 flex items-start justify-between gap-6"><h2 className="type-sub">{title}</h2><button className="icon-btn -mr-3 -mt-1" onClick={onClose} aria-label="Close"><X size={20} strokeWidth={1.5} /></button></div>
        {children}
      </div>
    </dialog>
  );
}
