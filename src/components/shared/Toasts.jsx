import { create } from 'zustand';
import { AnimatePresence, motion } from 'motion/react';

const useToasts = create(() => ({ list: [] }));
let n = 0;
const drop = (id) => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) }));
/** toast('Saved to your garage', { label: 'Open garage', run }) */
export const toast = (text, action) => { const id = ++n; useToasts.setState((s) => ({ list: [...s.list.slice(-1), { id, text, action }] })); setTimeout(drop, action ? 6000 : 3600, id); };

export default function Toasts() {
  const list = useToasts((s) => s.list);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(var(--header)+0.5rem)] z-60 flex flex-col items-center gap-2 px-4 desk:items-end desk:px-(--gutter)">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: -14, clipPath: 'inset(0 100% 0 0)' }} animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0% 0 0)' }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.4, ease: [0.22, 0.8, 0.24, 1] }} className="pointer-events-auto flex min-h-12 items-center gap-6 rounded-[2px] bg-ivory px-5 text-sm font-medium text-obsidian">
            {t.text}
            {t.action && <button className="min-h-11 font-semibold underline underline-offset-4" onClick={() => { drop(t.id); t.action.run(); }}>{t.action.label}</button>}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
