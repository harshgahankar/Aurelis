import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CarFront, Menu, X } from 'lucide-react';
import { Monogram, Wordmark } from '../shared/Logo.jsx';
import SoundToggle from '../buttons/SoundToggle.jsx';
import { useGarage } from '../../store/garageStore.js';

const NAV = [['/', 'Overview'], ['/specifications', 'Performance'], ['/interior', 'Interior'], ['/gallery', 'Gallery']];
export function Brand() {
  return <Link to="/" aria-label="AURELIS home" className="flex min-h-11 items-center gap-3.5"><Monogram size={25} /><Wordmark height={11.5} className="max-sm:hidden" /></Link>;
}
export function GarageLink() {
  const n = useGarage((s) => s.cars.length);
  return <Link to="/garage" className="icon-btn relative" aria-label={`My Garage, ${n} saved`} title="My Garage"><CarFront size={20} strokeWidth={1.4} />{n > 0 && <span className="tabular absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[0.625rem] font-bold leading-none text-obsidian">{n}</span>}</Link>;
}

export default function Header() {
  const { pathname } = useLocation(), [open, setOpen] = useState(false), [solid, setSolid] = useState(false);
  const over = ['/', '/interior', '/summary'].includes(pathname);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { const f = () => setSolid(window.scrollY > window.innerHeight * 0.85); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, [pathname]);
  useEffect(() => { if (!open) return; const f = (e) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [open]);
  const dark = !over || open || (solid && pathname !== '/'); // over the car, the header is only type
  return (
    <header className={`on-stage fixed inset-x-0 top-0 z-30 transition-colors duration-300 ${dark ? 'bg-obsidian text-ivory' : 'text-(--ink)'}`}>
      <div className="grid h-(--header) grid-cols-[1fr_auto_1fr] items-center px-(--gutter)">
        <Brand />
        <nav aria-label="Main" className="hidden gap-9 desk:flex">
          {NAV.map(([to, label]) => <NavLink key={to} to={to} end className="link link-quiet !text-[0.875rem]">{label}</NavLink>)}
        </nav>
        <div className="col-start-3 flex items-center justify-end gap-1">
          <GarageLink /><SoundToggle />
          <Link to="/configurator" className="btn btn-small ml-3 max-sm:hidden">Configure Yours</Link>
          <button className="icon-btn desk:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>{open ? <X size={22} strokeWidth={1.4} /> : <Menu size={22} strokeWidth={1.4} />}</button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="menu" aria-label="Menu" initial={{ height: 0 }} animate={{ height: 'calc(100dvh - var(--header))' }} exit={{ height: 0 }} transition={{ duration: 0.4 }} className="app-lock overflow-hidden bg-obsidian desk:hidden">
            <ul className="px-(--gutter) pt-8">
              {[...NAV, ['/garage', 'My Garage']].map(([to, label]) => <li key={to} className="border-b border-line"><NavLink to={to} end className="type-sub flex min-h-16 items-center aria-[current=page]:text-gold">{label}</NavLink></li>)}
            </ul>
            <div className="px-(--gutter) pt-8"><Link to="/configurator" className="btn w-full">Configure Yours <ArrowRight className="go" size={17} /></Link></div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
