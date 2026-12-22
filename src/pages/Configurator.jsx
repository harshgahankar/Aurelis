import { useEffect, useRef, useState } from 'react';
import { Bookmark, Maximize, Minimize, RotateCcw } from 'lucide-react';
import SoundToggle from '../components/buttons/SoundToggle.jsx';
import { Brand, GarageLink } from '../components/navigation/Header.jsx';
import { openSave } from '../components/shared/SaveDialog.jsx';
import { toast } from '../components/shared/Toasts.jsx';
import BottomSheet from '../configurator/BottomSheet.jsx';
import { EnvironmentList, StageTools, ViewList } from '../configurator/CameraPresets.jsx';
import ConfiguratorPanel, { openCategory } from '../configurator/ConfiguratorPanel.jsx';
import HotspotPanel from '../configurator/HotspotPanel.jsx';
import { VEHICLE } from '../data/vehicles.js';
import { canFullscreen, toggleFullscreen, useFullscreen } from '../hooks/useFullscreen.js';
import { useSidePanel } from '../hooks/useMedia.js';
import { useConfiguration } from '../store/configurationStore.js';
import { useVehicle } from '../store/vehicleStore.js';

const icon = { size: 19, strokeWidth: 1.4 };
export default function Configurator() {
  const side = useSidePanel(), root = useRef(), [category, setCategory] = useState('exterior'), full = useFullscreen(), failed = useVehicle((s) => s.failed); // a still picture has no camera to move
  const cover = (inset) => { const now = useVehicle.getState().inset; if (now.right !== inset.right || now.bottom !== inset.bottom) useVehicle.setState({ inset }); };
  useEffect(() => { // keep the car centred in the part of the screen the panel leaves free
    if (!side) return;
    const fit = () => cover({ right: root.current.querySelector('aside').offsetWidth, bottom: 0 });
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit);
  }, [side]);
  const reset = () => { const { config, load, reset: clear } = useConfiguration.getState(); clear(); toast('Back to the original specification', { label: 'Undo', run: () => load(config) }); };
  const pick = (id) => openCategory(id, setCategory);
  const tools = (
    <div className="flex items-center">
      <button className="icon-btn" aria-label="Reset configuration" title="Reset configuration" onClick={reset}><RotateCcw {...icon} /></button>
      <button className={side ? 'link link-quiet mx-3 !text-[0.8125rem]' : 'icon-btn'} aria-label="Save configuration" onClick={openSave}><Bookmark {...icon} />{side && <span className="max-xl:hidden">Save configuration</span>}</button>
      <GarageLink />{side && <SoundToggle />}
      {canFullscreen() && <button className="icon-btn" aria-pressed={full} aria-label="Fullscreen" title="Fullscreen" onClick={toggleFullscreen}>{full ? <Minimize {...icon} /> : <Maximize {...icon} />}</button>}
    </div>
  );
  return (
    <div ref={root} className="page-over app-lock on-stage" style={{ '--panel': 'clamp(20.5rem, 27vw, 27rem)' }}>
      <div className={`scrim-top absolute left-0 top-0 flex h-(--header) items-center justify-between px-(--gutter) max-desk:pr-2 ${side ? 'right-(--panel)' : 'right-0'}`}>
        <div className="flex items-center gap-6"><Brand /><span className="text-sm text-(--ink-soft) max-xl:hidden">{VEHICLE.model}</span></div>{tools}
      </div>
      {side ? (
        <>
          <HotspotPanel onCategory={pick} className="absolute bottom-32 left-(--gutter)" />
          {!failed && <div className="scrim-bottom absolute bottom-0 left-0 right-(--panel) flex items-end justify-between gap-6 px-(--gutter) pb-5">
            <div className="no-bar min-w-0 overflow-x-auto"><EnvironmentList /><ViewList /></div><StageTools className="-mr-3 shrink-0" />
          </div>}
          <ConfiguratorPanel category={category} setCategory={setCategory} />
        </>
      ) : (
        <>
          {!failed && <StageTools className="absolute right-2 top-(--header) on-dark flex-col rounded-[2px] bg-obsidian/75 text-ivory" />}
          {!failed && <div className="scrim-bottom absolute inset-x-0 bottom-[calc(46svh+4.75rem)]"><EnvironmentList className="no-bar takes-pointer overflow-x-auto px-5" /><ViewList className="no-bar takes-pointer -mt-2 overflow-x-auto px-5" /></div>}
          <BottomSheet category={category} setCategory={setCategory} onCover={(bottom) => cover({ right: 0, bottom })} />
          <HotspotPanel onCategory={pick} className="absolute inset-x-5 bottom-24 z-10 !w-auto" />
        </>
      )}
    </div>
  );
}
