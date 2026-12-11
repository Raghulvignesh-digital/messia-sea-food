import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Category } from "../../types";
import { fetchCatalog } from "../../services/catalog";
import { saveCategory } from "../../services/admin";
import { errorMessage } from "../../utils/errors";

function Row({ cat, onSaved, onError }: { cat: Category; onSaved: () => void; onError: (m: string) => void }) {
  const [name, setName] = useState(cat.name);
  const [order, setOrder] = useState(String(cat.sortOrder));
  const [active, setActive] = useState(cat.isActive);
  const dirty = name !== cat.name || Number(order) !== cat.sortOrder || active !== cat.isActive;

  const save = async () => {
    if (!name.trim()) return onError("Category name cannot be empty.");
    try {
      await saveCategory(cat.id, { name, sortOrder: Number(order) || 0, isActive: active });
      onSaved();
    } catch (e) {
      onError(errorMessage(e));
    }
  };

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-3">
      <input aria-label="Category name" value={name} onChange={(e) => setName(e.target.value)} className="min-w-40 flex-1 rounded-lg border border-line px-3 py-2" />
      <input aria-label="Display order" type="number" value={order} onChange={(e) => setOrder(e.target.value)} className="w-20 rounded-lg border border-line px-3 py-2" />
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4" />Shown</label>
      <button type="button" disabled={!dirty} onClick={() => void save()} className="rounded-full bg-ocean-700 px-5 py-2 text-sm font-bold text-white disabled:opacity-40">Save</button>
    </li>
  );
}

export default function AdminCategories() {
  const [cats, setCats] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  const load = useCallback(async () => {
    try {
      setCats((await fetchCatalog(true)).categories);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await saveCategory(null, { name: newName, sortOrder: cats.length + 1, isActive: true });
      setNewName("");
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-ocean-900">Categories</h1>
      <p className="mt-1 text-sm text-mute">Hide a category to remove it from the shop. Products keep their category.</p>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <form onSubmit={add} className="mt-4 flex gap-3">
        <input aria-label="New category name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New category name" className="flex-1 rounded-lg border border-line px-3 py-2" />
        <button type="submit" className="rounded-full bg-fresh-600 px-5 py-2 font-bold text-white">Add category</button>
      </form>
      <ul className="mt-4 space-y-3">
        {cats.map((c) => <Row key={`${c.id}-${c.name}-${c.sortOrder}-${c.isActive}`} cat={c} onSaved={() => void load()} onError={setError} />)}
      </ul>
    </div>
  );
}
