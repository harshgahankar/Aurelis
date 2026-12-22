import { Link } from 'react-router';
import { Monogram, Wordmark } from '../shared/Logo.jsx';

const LINKS = [['/configurator', 'Configurator'], ['/interior', 'Interior'], ['/specifications', 'Specifications'], ['/gallery', 'Gallery'], ['/garage', 'My Garage']];
export default function Footer() {
  return (
    <footer className="relative bg-obsidian px-(--gutter) pb-8 pt-16 text-ivory">
      <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-6">
        <Link to="/" aria-label="AURELIS home" className="flex items-center gap-4"><Monogram size={30} /><Wordmark height={13} /></Link>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8">{LINKS.map(([to, label]) => <Link key={to} to={to} className="link link-quiet">{label}</Link>)}</nav>
      </div>
      <div className="mt-12 flex flex-wrap justify-between gap-x-12 gap-y-2 border-t border-line pt-6 text-[0.8125rem] leading-relaxed text-grey">
        <p className="max-w-xl">AURELIS is a fictional marque. Specifications and prices are part of the design study.</p>
        <p className="max-w-xl">Car adapted from <a className="underline underline-offset-4 hover:text-ivory" href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept" target="_blank" rel="noreferrer">CarConcept</a> by Darmstadt Graphics Group GmbH, <a className="underline underline-offset-4 hover:text-ivory" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</p>
      </div>
    </footer>
  );
}
