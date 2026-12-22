import { ambientFace, leatherFace } from '../../configurator/InteriorSelector.jsx';
import { TRIM_FACE } from '../../configurator/TrimSelector.jsx';

/** A small sample of any chosen option, drawn the same way as in the configurator. */
export default function Face({ group, option, className = 'w-11' }) {
  const picture = { wheels: 'wheel', seats: 'seat' }[group], style = picture ? { backgroundImage: `url('/images/options/${picture}-${option.id}.webp')`, backgroundSize: picture === 'wheel' ? '250%' : '150%', '--shine': 0 } : { trim: () => TRIM_FACE[option.id], leather: () => leatherFace(option), ambient: () => ambientFace(option) }[group]?.() ?? { '--c': option.hex };
  if (!picture && group !== 'trim' && !option.hex) return <span className={className} />;
  return <span aria-hidden="true" className={`swatch-face shrink-0 !rounded-[3px] ${className}`} style={style} />;
}
