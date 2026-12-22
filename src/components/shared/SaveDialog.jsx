import { useState } from 'react';
import { create } from 'zustand';
import { useNavigate } from 'react-router';
import Dialog from './Dialog.jsx';
import { toast } from './Toasts.jsx';
import { optionOf, resolve } from '../../utils/configuration.js';
import { useConfiguration } from '../../store/configurationStore.js';
import { useGarage } from '../../store/garageStore.js';
import { useVehicle } from '../../store/vehicleStore.js';

const useSave = create(() => ({ open: false }));
export const openSave = () => useSave.setState({ open: true });
const close = () => useSave.setState({ open: false });

export default function SaveDialog() { return useSave((s) => s.open) ? <Form /> : null; }
function Form() {
  const config = useConfiguration((s) => s.config), save = useGarage((s) => s.save), navigate = useNavigate();
  const [name, setName] = useState(`${optionOf('paint', resolve(config).paint).name} GT`), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    let thumb = '/images/fallback.webp'; // the still is used only where the 3D car cannot run
    if (useVehicle.getState().ready && !useVehicle.getState().failed) thumb = (await import('../../three/capture.js')).capture({ view: 'frontQuarter', width: 800, height: 450, quality: 0.82 });
    try { save({ name, config, thumb }); } catch { setBusy(false); toast('Your browser storage is full. Delete a saved car, then try again.'); return; }
    close(); toast('Saved to your garage', { label: 'Open garage', run: () => navigate('/garage') });
  };
  return (
    <Dialog title="Save this configuration" onClose={close}>
      <form onSubmit={submit}>
        <label className="mb-2 block text-sm text-grey" htmlFor="car-name">Name</label>
        <input id="car-name" className="field" value={name} maxLength={48} required autoFocus onFocus={(e) => e.target.select()} onChange={(e) => setName(e.target.value)} />
        <p className="mt-3 text-sm text-grey">Saved on this device, with a picture of the car as it looks now.</p>
        <div className="mt-8 flex gap-3"><button className="btn" disabled={busy || !name.trim()}>Save configuration</button><button type="button" className="btn btn-line" onClick={close}>Cancel</button></div>
      </form>
    </Dialog>
  );
}
