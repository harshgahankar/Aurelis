import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Vector3 } from 'three';
import { HOTSPOTS, CABIN_HOTSPOTS } from '../data/hotspots.js';
import { VIEWS } from '../data/views.js';
import { useVehicle } from '../store/vehicleStore.js';

function Marker({ spot }) {
  const button = useRef(), out = useMemo(() => spot.out && new Vector3(...spot.out).normalize(), [spot]), at = useMemo(() => new Vector3(...spot.at), [spot]), v = useMemo(() => new Vector3(), []);
  const active = useVehicle((s) => s.hotspot === spot.id);
  useFrame(({ camera }) => { // a marker on the far side of the car is hidden, not drawn through it
    if (!button.current) return;
    const facing = !out || v.copy(camera.position).sub(at).normalize().dot(out) > 0.16;
    button.current.style.opacity = facing ? 1 : 0; button.current.style.pointerEvents = facing ? 'auto' : 'none'; button.current.tabIndex = facing ? 0 : -1;
  });
  return (
    <Html position={spot.at} center zIndexRange={[5, 1]}>
      <button ref={button} className="hotspot" aria-pressed={active} aria-label={`Show ${spot.name}`} onClick={() => { const s = useVehicle.getState(); active ? s.set({ hotspot: null }) : (s.set({ hotspot: spot.id }), s.look(spot.view)); }}>
        <span className="hotspot-label">{spot.name}</span>
      </button>
    </Html>
  );
}
export default function VehicleHotspots() {
  const mode = useVehicle((s) => s.mode), on = useVehicle((s) => s.hotspots), view = useVehicle((s) => s.view), ready = useVehicle((s) => s.revealed);
  if (!on || !ready || (mode !== 'orbit' && mode !== 'cabin')) return null;
  const spots = mode === 'cabin' ? CABIN_HOTSPOTS : VIEWS[view]?.kind === 'cabin' ? [] : HOTSPOTS;
  return spots.map((s) => <Marker key={s.id} spot={s} />);
}
