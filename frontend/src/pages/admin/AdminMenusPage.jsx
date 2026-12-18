import React, { useState, useMemo } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import { getApiErrorMessage } from '../../services/api';
import NumericInput from '../../components/common/NumericInput';

export default function AdminMenusPage() {
  const {
    adminMenus,
    adminServices,
    adminAddMenu,
    adminEditMenu,
    adminRemoveMenu,
    showFeedback,
    confirmAction,
  } = useCatering();

  const [filterService, setFilterService] = useState('all'); // 'all' | 'joglo' | 'snack_box'
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  // Derive available categories from existing menus (with seeded fallback IDs 1, 2, 3)
  const categories = useMemo(() => {
    const map = new Map([
      [1, { id: 1, name: 'Paket Prasmanan', service_code: 'prasmanan' }],
      [2, { id: 2, name: 'Gubukan Nusantara', service_code: 'joglo' }],
      [3, { id: 3, name: 'Gubukan Dessert & Minuman', service_code: 'joglo' }],
    ]);
    adminMenus.forEach((m) => {
      if (m.category?.id) {
        map.set(m.category.id, {
          id: m.category.id,
          name: m.category.name,
          service_code: m.service?.code || 'joglo',
        });
      }
    });
    return Array.from(map.values());
  }, [adminMenus]);

  const jogloServiceId = adminServices.find((s) => s.code === 'joglo')?.id || 2;

  // Form states
  const [name, setName] = useState('');
  const [serviceId, setServiceId] = useState(jogloServiceId);
  const [categoryId, setCategoryId] = useState(2);
  const [price, setPrice] = useState(10000);
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const showMessage = (text, type = 'success') => {
    setNotice({ type, text });
    if (type === 'success') {
      setTimeout(() => setNotice(null), 3000);
      showFeedback({ type: 'success', title: 'Katalog Menu Diperbarui', message: text });
    } else {
      showFeedback({ type: 'error', title: 'Gagal Memproses Menu', message: text });
    }
  };

  const resetForm = () => {
    setName('');
    setServiceId(jogloServiceId);
    setCategoryId(2);
    setPrice(10000);
    setDescription('');
    setIsActive(true);
    setIsAdding(false);
    setEditingId(null);
  };

  const handleEditClick = (menu) => {
    setEditingId(menu.id);
    setName(menu.name);
    setServiceId(menu.service_id || menu.service?.id || jogloServiceId);
    setCategoryId(menu.category_id || menu.category?.id || 2);
    setPrice(Number(menu.price_per_portion));
    setDescription(menu.description || '');
    setIsActive(menu.is_active !== false);
    setIsAdding(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showMessage('Nama menu wajib diisi minimal 2 karakter.', 'error');
      return;
    }
    if (!price || Number(price) < 1000) {
      showMessage('Harga per porsi wajib diisi minimal Rp1.000.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        service_id: Number(serviceId),
        category_id: Number(categoryId),
        name: name.trim(),
        price_per_portion: Number(price),
        description: description.trim(),
        is_active: Boolean(isActive),
      };

      if (editingId) {
        await adminEditMenu(editingId, payload);
        showMessage(`Menu "${name}" berhasil diperbarui.`);
      } else {
        await adminAddMenu(payload);
        showMessage(`Menu baru "${name}" berhasil ditambahkan.`);
      }
      resetForm();
    } catch (err) {
      showMessage(getApiErrorMessage(err, 'Gagal menyimpan data menu.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const ok = await confirmAction({
      title: 'Hapus Menu',
      message: `Menu "${item.name}" akan dihapus permanen dari database. Lanjutkan?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      await adminRemoveMenu(item.id);
      showMessage(`Menu "${item.name}" berhasil dihapus.`);
    } catch (err) {
      showMessage(getApiErrorMessage(err, 'Gagal menghapus menu.'), 'error');
    }
  };

  const catalog2027Menus = adminMenus.filter((m) => m.service?.code !== 'prasmanan');
  const displayedMenus = catalog2027Menus.filter((m) => {
    if (filterService === 'all') return true;
    return m.service?.code === filterService;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Manajemen Menu Joglo &amp; Snack Box 2027
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Kelola seluruh item Gubokan Joglo dan Kue &amp; Snack Box Katalog 2027 beserta foto produk.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setIsAdding(true);
          }}
          className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-gold-accent" />
          <span>Tambah Menu Baru</span>
        </button>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
            notice.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notice.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Service Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `Semua Menu 2027 (${catalog2027Menus.length})` },
          {
            key: 'joglo',
            label: `Gubokan Joglo (${catalog2027Menus.filter((m) => m.service?.code === 'joglo').length})`,
          },
          {
            key: 'snack_box',
            label: `Kue & Snack Box (${catalog2027Menus.filter((m) => m.service?.code === 'snack_box').length})`,
          },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterService(tab.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterService === tab.key
                ? 'bg-primary text-white'
                : 'bg-white border border-slate-border text-slate-muted hover:text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ADD / EDIT FORM */}
      {(isAdding || editingId) && (
        <div className="bg-white border-2 border-primary/20 rounded-xl p-6 shadow-md space-y-4">
          <h3 className="font-serif text-lg font-bold text-primary border-b pb-2">
            {editingId ? 'Edit Data & Foto Menu' : 'Tambah Menu Baru'}
          </h3>

          <form noValidate onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-primary">Nama Menu *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Siomay Bandung Tenggiri"
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Jenis Layanan *</label>
              <select
                value={serviceId}
                onChange={(e) => {
                  const nextSvcId = Number(e.target.value);
                  setServiceId(nextSvcId);
                  const svc = adminServices.find((s) => s.id === nextSvcId);
                  if (svc?.code === 'prasmanan') {
                    setCategoryId(1);
                  } else if (categoryId === 1) {
                    setCategoryId(2);
                  }
                }}
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              >
                {adminServices.length > 0 ? (
                  adminServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))
                ) : (
                  <>
                    <option value={1}>Prasmanan</option>
                    <option value={2}>Joglo / Gubukan</option>
                  </>
                )}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Kategori Menu *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-primary">Harga Satuan Per Porsi (Rp) *</label>
              <NumericInput
                thousands
                maxLength={10}
                value={price}
                onChange={setPrice}
                className="w-full p-2 rounded border border-slate-border font-sans tabular-nums font-bold text-primary outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-primary">Deskripsi Masakan</label>
              <textarea
                rows="2"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Penjelasan komposisi bahan, rasa, dan penyajian..."
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between pt-2 border-t">
              <label className="inline-flex items-center gap-2 font-semibold text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Menu Aktif Ditampilkan di Katalog</span>
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3 py-1.5 rounded border border-slate-border hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded bg-primary hover:bg-navy-dark text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Menu'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MENUS TABLE */}
      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-primary uppercase font-bold text-[10px] tracking-wider border-b border-slate-border">
              <tr>
                <th className="py-3 px-4">Nama Menu</th>
                <th className="py-3 px-4">Layanan</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Harga / Porsi</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Deskripsi</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedMenus.map((item) => {
                return (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-primary">{item.name}</td>
                    <td className="py-3 px-4">{item.service?.name || '-'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                        {item.category?.name || '-'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-sans tabular-nums font-bold text-primary">
                      Rp{Number(item.price_per_portion || 0).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.is_active !== false
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.is_active !== false ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-muted max-w-xs truncate">{item.description}</td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEditClick(item)}
                        className="p-1 hover:text-primary rounded text-slate-500 cursor-pointer"
                        title="Edit Menu & Foto"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-1 hover:text-rose-600 rounded text-slate-400 cursor-pointer"
                        title="Hapus Menu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
