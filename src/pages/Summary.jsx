import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Bookmark, FileDown, ImageDown, PenLine, Share2 } from 'lucide-react';
import Footer from '../components/layout/Footer.jsx';
import AnimatedPrice from '../components/shared/AnimatedPrice.jsx';
import Dialog from '../components/shared/Dialog.jsx';
import Face from '../components/shared/Face.jsx';
import { Monogram, Wordmark } from '../components/shared/Logo.jsx';
import { openSave } from '../components/shared/SaveDialog.jsx';
import { toast } from '../components/shared/Toasts.jsx';
import { VEHICLE } from '../data/vehicles.js';
import { useConfiguration } from '../store/configurationStore.js';
import { useVehicle } from '../store/vehicleStore.js';
import { decodeConfig, encodeConfig, optionOf, priceOf, referenceOf, shareUrl } from '../utils/configuration.js';
import { save } from '../utils/download.js';
import { priceLabel, rupees } from '../utils/format.js';

const icon = { size: 18, strokeWidth: 1.4 };
export default function Summary() {
  const config = useConfiguration((s) => s.config), built = useConfiguration((s) => s.built), ready = useVehicle((s) => s.ready && !s.failed), failed = useVehicle((s) => s.failed);
  const [params, setParams] = useSearchParams(), code = params.get('c'), [busy, setBusy] = useState(null), [link, setLink] = useState(null), [paper, setPaper] = useState(null);
  const { base, lines, total } = priceOf(config);

  useEffect(() => { // a shared link carries its car in ?c=
    if (code === null) return;
    const shared = decodeConfig(code), { config: mine, load } = useConfiguration.getState();
    if (!shared) toast('That link does not hold a valid configuration, so this is your own car.');
    else if (encodeConfig(shared) !== encodeConfig(mine)) { load(shared); toast('Shared configuration opened', { label: 'Back to mine', run: () => load(mine) }); }
    setParams({}, { replace: true });
  }, [code]);

  const job = (name, run) => async () => { setBusy(name); await new Promise((r) => setTimeout(r, 40)); try { await run(); } catch (e) { console.error(e); toast(`The ${name} could not be made. Reload the page and try again.`); setBusy(null); } };
  const pdf = job('PDF', async () => {
    const [{ configurationPdf, REAR }, { capture }] = await Promise.all([import('../utils/pdf.js'), import('../three/capture.js')]);
    const { blob, name } = await configurationPdf(config, ready ? { front: capture({ view: 'hero', width: 1920, height: 1080 }), rear: capture({ view: 'rearQuarter', width: 1680, height: Math.round(1680 / REAR) }) } : null);
    save(blob, name); toast('PDF saved to your downloads'); setBusy(null);
  });
  const wallpaper = job('wallpaper', async () => { // shaped for the screen in front of the visitor
    const { capture } = await import('../three/capture.js'), tall = window.innerHeight > window.innerWidth, [w, h] = tall ? [720, 1560] : [1920, 1080];
    setPaper({ src: capture({ view: 'hero', width: w * 2, height: h * 2, quality: 0.95 }), w, h });
  });
  const share = async () => {
    const url = shareUrl(config);
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: `${VEHICLE.name}, ${optionOf('paint', built.paint).name}`, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { setLink(url); }
  };
  const actions = [['Download Configuration PDF', FileDown, pdf, busy || (!ready && !failed)], ['Share Configuration', Share2, share], ['Download Vehicle Wallpaper', ImageDown, wallpaper, busy || !ready]];
  const sections = [...new Set(lines.map((l) => l.section))];

  return (
    <div>
      <section aria-label="Your car" className="scrim-bottom relative flex min-h-svh flex-col justify-between px-(--gutter) pb-[clamp(1.5rem,4vh,3rem)] pt-[calc(var(--header)+2vh)] text-(--ink)">
        <h1 className="type-section">Your AURELIS GT</h1>
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <div><p className="text-sm text-(--ink-soft)">Total price</p><AnimatedPrice value={total} className="figure text-[clamp(1.9rem,3.1vw,3rem)] leading-tight" /></div>
          <div className="flex flex-wrap items-center gap-3 max-sm:w-full max-sm:*:flex-1 max-sm:*:px-3"><Link to="/configurator" className="btn btn-line"><PenLine {...icon} />Edit Configuration</Link><button className="btn" onClick={openSave}><Bookmark {...icon} />Save to Garage</button></div>
        </div>
      </section>

      <div className="relative bg-obsidian text-ivory">
        <div className="grid gap-x-20 gap-y-14 px-(--gutter) py-[clamp(4rem,9vw,8rem)] desk:grid-cols-[4fr_8fr]">
          <div className="self-start desk:sticky desk:top-[calc(var(--header)+3rem)]">
            <h2 className="type-sub">Specification and price</h2>
            <p className="mt-4 text-sm text-grey">Reference <span className="type-tech ml-2 text-ivory">{referenceOf(config)}</span></p>
            <ul className="mt-9 max-w-sm border-b border-line">{actions.map(([label, Icon, run, off]) => <li key={label} className="border-t border-line"><button className="group flex min-h-14 w-full items-center justify-between gap-6 text-left text-[0.9375rem] font-medium transition-colors duration-200 hover:text-gold-light disabled:opacity-40" disabled={!!off} onClick={run}>{label}<Icon {...icon} /></button></li>)}</ul>
            <p role="status" className="mt-3 h-5 text-sm text-grey">{busy && `Making your ${busy}…`}</p>
          </div>
          <div>
            <Row a={VEHICLE.name} b={VEHICLE.variant} price={rupees(base)} />
            {sections.map((s) => (
              <section key={s} aria-label={s} className="mt-10"><h3 className="type-sub mb-3 !text-[1.625rem]">{s}</h3>
                {lines.filter((l) => l.section === s).map((l) => <Row key={l.key} a={l.label === 'Package' ? null : l.label} b={l.value} face={config[l.key] && <Face group={l.key} option={optionOf(l.key, built[l.key])} />} price={l.includedBy && !l.price ? `In ${l.includedBy}` : priceLabel(l.price)} />)}
              </section>
            ))}
            <div className="mt-12 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-t border-gold pt-6"><p className="type-sub">Total price</p><p className="figure text-[clamp(1.9rem,3.1vw,3rem)]">{rupees(total)}</p></div>
          </div>
        </div>
        <Footer />
      </div>
      {link && <Dialog title="Share this configuration" onClose={() => setLink(null)}><label className="mb-2 block text-sm text-grey" htmlFor="share-link">Copy this link. It opens the same car anywhere.</label><input id="share-link" className="field" readOnly autoFocus value={link} onFocus={(e) => e.target.select()} /></Dialog>}
      {paper && <Wallpaper {...paper} onDone={(url) => { if (url) { save(url, `aurelis-gt-wallpaper-${paper.w * 2}x${paper.h * 2}.jpg`); toast('Wallpaper saved to your downloads'); } else toast('The wallpaper could not be made. Reload the page and try again.'); setPaper(null); setBusy(null); }} />}
    </div>
  );
}
const Row = ({ a, b, price, face }) => <div className="flex items-center gap-5 border-t border-line py-3">{face}<div className="min-w-0 flex-1">{a && <p className="text-[0.8125rem] text-grey">{a}</p>}<p className="font-medium">{b}</p></div><p className="tabular text-right text-[0.9375rem]">{price}</p></div>;

/** Sets the render and the brand together off screen, then saves the result as one picture. */
function Wallpaper({ src, w, h, onDone }) {
  const node = useRef(), done = useRef(false);
  const shoot = async () => { if (done.current) return; done.current = true; try { const { toJpeg } = await import('html-to-image'); onDone(await toJpeg(node.current, { pixelRatio: 2, quality: 0.94, skipFonts: true, width: w, height: h })); } catch (e) { console.error(e); onDone(null); } };
  return (
    <div aria-hidden="true" className="fixed left-0 top-0 h-0 w-0 overflow-hidden">
      <div ref={node} className="relative text-(--ink)" style={{ width: w, height: h }}><img src={src} alt="" width={w} height={h} onLoad={shoot} style={{ width: w, height: h, maxWidth: 'none' }} /><div className="absolute inset-x-0 flex flex-col items-center gap-5" style={{ bottom: h * 0.065 }}><Monogram size={40} /><Wordmark height={15} /></div></div>
    </div>
  );
}
