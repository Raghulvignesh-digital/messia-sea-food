import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import type { Category, CleaningOption, Product } from "../../types";
import { allCleaningOptions, cleaningLabels } from "../../data/catalog";
import { adjustStock, deleteProductImage, saveProduct, uploadProductImages } from "../../services/admin";
import { errorMessage } from "../../utils/errors";

interface Props {
  product: Product | null;
  categories: Category[];
  onSaved: () => void;
  onCancel: () => void;
}

export default function ProductForm({ product, categories, onSaved, onCancel }: Props) {
  const [name, setName] = useState(product?.name ?? "");
  const [tamilName, setTamilName] = useState(product?.tamilName ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? categories[0]?.id ?? "");
  const [price, setPrice] = useState(product ? String(product.pricePerKg) : "");
  const [stock, setStock] = useState(product ? String(product.stockKg) : "0");
  const [low, setLow] = useState(product ? String(product.lowStockKg) : "2");
  const [description, setDescription] = useState(product?.description ?? "");
  const [cleaning, setCleaning] = useState<CleaningOption[]>(product?.cleaningOptions ?? ["whole", "cleaned"]);
  const [isAvailable, setIsAvailable] = useState(product?.isAvailable ?? true);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [reason, setReason] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [images, setImages] = useState(product?.images ?? []);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toggleCleaning = (o: CleaningOption) =>
    setCleaning((c) => (c.includes(o) ? c.filter((x) => x !== o) : [...c, o]));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const priceNum = Number(price);
    const stockNum = Number(stock);
    const lowNum = Number(low);
    if (!name.trim()) return setError("Enter a product name.");
    if (!categoryId) return setError("Choose a category. Add one under Categories first if the list is empty.");
    if (!Number.isFinite(priceNum) || priceNum < 0 || price === "") return setError("Enter a price per kg.");
    if (!Number.isFinite(stockNum) || stockNum < 0) return setError("Stock cannot be negative.");
    if (!Number.isFinite(lowNum) || lowNum < 0) return setError("Low-stock level cannot be negative.");
    if (cleaning.length === 0) return setError("Choose at least one preparation option.");

    setBusy(true);
    try {
      const id = await saveProduct(product?.id ?? null, {
        name, tamilName, categoryId, pricePerKg: priceNum, lowStockKg: lowNum,
        isAvailable, isActive, description, cleaningOptions: cleaning,
      });
      if (stockNum !== (product?.stockKg ?? 0)) {
        await adjustStock(id, stockNum, reason.trim() || (product ? "Updated in admin" : "Initial stock"));
      }
      if (files.length > 0) await uploadProductImages(id, files, images.length, name.trim());
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const removeImage = async (id: string) => {
    const img = images.find((i) => i.id === id);
    if (!img) return;
    try {
      await deleteProductImage(img);
      setImages((list) => list.filter((i) => i.id !== id));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const field = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2";

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-line bg-white p-5">
      <h2 className="text-xl font-bold">{product ? `Edit ${product.name}` : "Add a product"}</h2>
      {product?.isDemo && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">This is a demo product. Saving it turns it into a real product, so set real prices and stock.</p>}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div><label htmlFor="pname" className="text-sm font-bold">Name</label><input id="pname" value={name} onChange={(e) => setName(e.target.value)} className={field} /></div>
        <div><label htmlFor="ptamil" className="text-sm font-bold">Tamil name (optional)</label><input id="ptamil" value={tamilName} onChange={(e) => setTamilName(e.target.value)} className={field} /></div>
        <div>
          <label htmlFor="pcat" className="text-sm font-bold">Category</label>
          <select id="pcat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={field}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.isActive ? "" : " (hidden)"}</option>)}
          </select>
        </div>
        <div><label htmlFor="pprice" className="text-sm font-bold">Price per kg (₹)</label><input id="pprice" type="number" min="0" step="0.01" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={field} /></div>
        <div><label htmlFor="pstock" className="text-sm font-bold">Stock (kg)</label><input id="pstock" type="number" min="0" step="0.5" inputMode="decimal" value={stock} onChange={(e) => setStock(e.target.value)} className={field} /></div>
        <div><label htmlFor="plow" className="text-sm font-bold">Warn when stock is at or below (kg)</label><input id="plow" type="number" min="0" step="0.5" inputMode="decimal" value={low} onChange={(e) => setLow(e.target.value)} className={field} /></div>
        {product && Number(stock) !== product.stockKg && (
          <div className="md:col-span-2"><label htmlFor="preason" className="text-sm font-bold">Reason for stock change (optional)</label><input id="preason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Example: Bought at Kasimedu today" className={field} /></div>
        )}
        <div className="md:col-span-2"><label htmlFor="pdesc" className="text-sm font-bold">Description</label><textarea id="pdesc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={field} /></div>
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm font-bold">Preparation options</legend>
        <div className="mt-2 flex flex-wrap gap-4">
          {allCleaningOptions.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cleaning.includes(o)} onChange={() => toggleCleaning(o)} className="h-4 w-4" />{cleaningLabels[o]}</label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} className="h-4 w-4" />Available to order</label>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4" />Shown in the shop</label>
      </div>

      <div className="mt-4">
        <p className="text-sm font-bold">Photos</p>
        {images.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-3">
            {images.map((i) => (
              <li key={i.id} className="relative">
                <img src={i.url} alt={i.alt} className="h-20 w-20 rounded-lg object-cover" />
                <button type="button" onClick={() => void removeImage(i.id)} aria-label="Remove photo" className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-white text-red-700 shadow"><Trash2 size={14} aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
        <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} className="mt-2 block text-sm" aria-label="Add photos" />
        <p className="mt-1 text-xs text-mute">Photos are shrunk automatically before upload. The first photo is the main one.</p>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
      <div className="mt-5 flex gap-3">
        <button type="submit" disabled={busy} className="rounded-full bg-ocean-700 px-6 py-2.5 font-bold text-white disabled:opacity-60">{busy ? "Saving…" : "Save product"}</button>
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-full border border-line px-6 py-2.5 font-bold">Cancel</button>
      </div>
    </form>
  );
}
