import { useState } from 'react';
import { X } from 'lucide-react';
import { useVehicle } from '../../store/vehicleStore.js';

/** Shown when the browser cannot draw the car: says what still works and how to get it back. */
export default function StageNotice() {
  const failed = useVehicle((s) => s.failed), [closed, setClosed] = useState(false);
  if (!failed || closed) return null;
  return (
    <div role="alert" className="fixed left-1/2 top-[calc(var(--header)+0.5rem)] z-40 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 border border-line bg-carbon p-5 text-sm text-ivory">
      <button className="icon-btn absolute right-1 top-1" aria-label="Close this message" onClick={() => setClosed(true)}><X size={18} strokeWidth={1.4} /></button>
      <p className="pr-9 font-semibold">The 3D car could not start</p>
      <p className="mt-1 text-grey">You are seeing a still image. Every option and price still works. To bring the car back, turn on hardware acceleration in your browser or reload the page.</p>
      <button className="link mt-2" onClick={() => window.location.reload()}>Reload the page</button>
    </div>
  );
}
