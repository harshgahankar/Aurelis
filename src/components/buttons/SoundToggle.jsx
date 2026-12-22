import { Volume2, VolumeX } from 'lucide-react';
import { useSound } from '../../utils/sound.js';

export default function SoundToggle() {
  const on = useSound((s) => s.on), toggle = useSound((s) => s.toggle);
  return <button className="icon-btn" aria-pressed={on} aria-label="Sound" title={on ? 'Turn sound off' : 'Turn sound on'} onClick={toggle}>{on ? <Volume2 size={20} strokeWidth={1.4} /> : <VolumeX size={20} strokeWidth={1.4} />}</button>;
}
