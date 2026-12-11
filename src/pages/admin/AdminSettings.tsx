import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  fetchAdminSettings,
  saveDeliveryArea,
  saveShopSettings,
  type DeliveryAreaAdmin,
  type ShopSettings,
} from "../../services/admin";
import { errorMessage } from "../../utils/errors";

const emptyArea = {
  name: "",
  delivery_charge: 10,
  min_order: 150,
  delivery_window: "7 to 10 am",
  is_active: true,
};

export default function AdminSettings() {
  const [areas, setAreas] = useState<DeliveryAreaAdmin[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [newArea, setNewArea] = useState(emptyArea);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchAdminSettings();
      setAreas(data.areas);
      setSettings(data.settings);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSettingsForm = async (event: FormEvent) => {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await saveShopSettings(settings);
      setSuccess("Shop settings saved.");
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const updateArea = async (area: DeliveryAreaAdmin) => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await saveDeliveryArea(area);
      setSuccess(`${area.name} updated.`);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const addArea = async (event: FormEvent) => {
    event.preventDefault();
    if (!newArea.name.trim()) return setError("Enter the delivery area name.");
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await saveDeliveryArea(newArea);
      setNewArea(emptyArea);
      setSuccess("Delivery area added.");
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-mute">Loading settings…</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-ocean-900">Settings</h1>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {success && <p role="status" className="mt-3 rounded-lg bg-fresh-50 px-3 py-2 text-sm text-fresh-700">{success}</p>}

      {settings && (
        <form onSubmit={saveSettingsForm} className="mt-4 grid gap-3 rounded-2xl border border-line bg-white p-4 md:grid-cols-2">
          <label className="text-sm font-bold">UPI ID
            <input className="mt-1 w-full rounded-lg border border-line px-3 py-2" value={settings.upi_id} onChange={(e) => setSettings({ ...settings, upi_id: e.target.value })} />
          </label>
          <label className="text-sm font-bold">WhatsApp number
            <input className="mt-1 w-full rounded-lg border border-line px-3 py-2" value={settings.whatsapp_number} onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })} />
          </label>
          <label className="text-sm font-bold">Business phone
            <input className="mt-1 w-full rounded-lg border border-line px-3 py-2" value={settings.business_phone} onChange={(e) => setSettings({ ...settings, business_phone: e.target.value })} />
          </label>
          <label className="text-sm font-bold">Business hours
            <input className="mt-1 w-full rounded-lg border border-line px-3 py-2" value={settings.business_hours} onChange={(e) => setSettings({ ...settings, business_hours: e.target.value })} />
          </label>
          <label className="text-sm font-bold">Free delivery above (Rs.)
            <input type="number" min="0" className="mt-1 w-full rounded-lg border border-line px-3 py-2" value={settings.free_delivery_above} onChange={(e) => setSettings({ ...settings, free_delivery_above: Number(e.target.value) })} />
          </label>
          <label className="text-sm font-bold">Default delivery charge (Rs.)
            <input type="number" min="0" className="mt-1 w-full rounded-lg border border-line px-3 py-2" value={settings.default_delivery_charge} onChange={(e) => setSettings({ ...settings, default_delivery_charge: Number(e.target.value) })} />
          </label>
          <label className="text-sm font-bold">Default minimum order (Rs.)
            <input type="number" min="0" className="mt-1 w-full rounded-lg border border-line px-3 py-2" value={settings.min_order_amount} onChange={(e) => setSettings({ ...settings, min_order_amount: Number(e.target.value) })} />
          </label>
          <label className="flex items-center gap-2 text-sm font-bold md:pt-6">
            <input type="checkbox" checked={settings.store_open} onChange={(e) => setSettings({ ...settings, store_open: e.target.checked })} />
            Store is open
          </label>
          <button type="submit" disabled={saving} className="rounded-full bg-ocean-700 px-5 py-2.5 font-bold text-white md:col-span-2">Save shop settings</button>
        </form>
      )}

      <h2 className="mt-8 text-xl font-bold text-ocean-900">Delivery areas</h2>
      <form onSubmit={addArea} className="mt-3 grid gap-2 rounded-2xl bg-ocean-50 p-4 md:grid-cols-[1fr_120px_120px_150px_auto]">
        <input aria-label="Area name" placeholder="Area name" className="rounded-lg border border-line px-3 py-2" value={newArea.name} onChange={(e) => setNewArea({ ...newArea, name: e.target.value })} />
        <input aria-label="Delivery charge" type="number" min="0" className="rounded-lg border border-line px-3 py-2" value={newArea.delivery_charge} onChange={(e) => setNewArea({ ...newArea, delivery_charge: Number(e.target.value) })} />
        <input aria-label="Minimum order" type="number" min="0" className="rounded-lg border border-line px-3 py-2" value={newArea.min_order} onChange={(e) => setNewArea({ ...newArea, min_order: Number(e.target.value) })} />
        <input aria-label="Delivery window" placeholder="7 to 10 am" className="rounded-lg border border-line px-3 py-2" value={newArea.delivery_window} onChange={(e) => setNewArea({ ...newArea, delivery_window: e.target.value })} />
        <button type="submit" disabled={saving} className="rounded-full bg-fresh-600 px-4 py-2 font-bold text-white">Add area</button>
      </form>

      <ul className="mt-4 space-y-3">
        {areas.map((area) => (
          <DeliveryAreaRow key={area.id} area={area} onSave={updateArea} saving={saving} />
        ))}
      </ul>
    </div>
  );
}

function DeliveryAreaRow({ area, onSave, saving }: { area: DeliveryAreaAdmin; onSave: (area: DeliveryAreaAdmin) => void; saving: boolean }) {
  const [draft, setDraft] = useState(area);
  const dirty = JSON.stringify(draft) !== JSON.stringify(area);

  return (
    <li className="grid items-center gap-2 rounded-2xl border border-line bg-white p-3 md:grid-cols-[1fr_120px_120px_150px_auto_auto]">
      <input aria-label={`${area.name} name`} className="rounded-lg border border-line px-3 py-2" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      <input aria-label={`${area.name} delivery charge`} type="number" min="0" className="rounded-lg border border-line px-3 py-2" value={draft.delivery_charge} onChange={(e) => setDraft({ ...draft, delivery_charge: Number(e.target.value) })} />
      <input aria-label={`${area.name} minimum order`} type="number" min="0" className="rounded-lg border border-line px-3 py-2" value={draft.min_order} onChange={(e) => setDraft({ ...draft, min_order: Number(e.target.value) })} />
      <input aria-label={`${area.name} delivery window`} className="rounded-lg border border-line px-3 py-2" value={draft.delivery_window} onChange={(e) => setDraft({ ...draft, delivery_window: e.target.value })} />
      <label className="text-sm font-bold"><input type="checkbox" checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} /> Active</label>
      <button type="button" disabled={!dirty || saving} onClick={() => onSave(draft)} className="rounded-full bg-ocean-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Save</button>
    </li>
  );
}
