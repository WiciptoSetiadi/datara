import React, { useState } from 'react';
import { Cpu, Plus, Edit2, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCatering } from '../../context/CateringContext';
import { getApiErrorMessage } from '../../services/api';

function parseComponents(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AdminRulesPage() {
  const {
    adminRules,
    adminAddRule,
    adminEditRule,
    adminRemoveRule,
    showFeedback,
    confirmAction,
  } = useCatering();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState(1);
  const [buffetSlots, setBuffetSlots] = useState(1);
  const [jogloSlots, setJogloSlots] = useState(2);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const showMessage = (text, type = 'success') => {
    setNotice({ type, text });
    if (type === 'success') {
      setTimeout(() => setNotice(null), 3000);
      showFeedback({ type: 'success', title: 'Aturan Rekomendasi Diperbarui', message: text });
    } else {
      showFeedback({ type: 'error', title: 'Gagal Memproses Aturan', message: text });
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setName('');
    setDescription('');
    setPriority((adminRules?.length || 0) + 1);
    setBuffetSlots(1);
    setJogloSlots(2);
    setIsActive(true);
    setShowForm(false);
  };

  const handleEditClick = (rule) => {
    const comps = parseComponents(rule.components_json);
    const bSlot = comps.find((c) => c.service_type === 'buffet' || c.service_code === 'prasmanan')?.slots || 0;
    const jSlot = comps.find((c) => c.service_type === 'joglo' || c.service_code === 'joglo')?.slots || 0;

    setEditingId(rule.id);
    setCode(rule.code);
    setName(rule.name);
    setDescription(rule.description || '');
    setPriority(Number(rule.priority || 1));
    setBuffetSlots(Number(bSlot));
    setJogloSlots(Number(jSlot));
    setIsActive(rule.is_active !== false);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      showMessage('Kode aturan dan nama konfigurasi wajib diisi.', 'error');
      return;
    }
    if (!Number(priority) || Number(priority) < 1) {
      showMessage('Prioritas urutan minimal 1.', 'error');
      return;
    }
    const bCount = Number(buffetSlots || 0);
    const jCount = Number(jogloSlots || 0);

    if (bCount <= 0 && jCount <= 0) {
      showMessage('Minimal harus ada 1 slot Prasmanan atau 1 slot Joglo.', 'error');
      return;
    }

    const components_json = [];
    if (bCount > 0) {
      components_json.push({ service_code: 'prasmanan', service_type: 'buffet', slots: bCount });
    }
    if (jCount > 0) {
      components_json.push({ service_code: 'joglo', service_type: 'joglo', slots: jCount });
    }

    setSaving(true);
    try {
      const payload = {
        code: code.trim(),
        name: name.trim(),
        description: description.trim(),
        priority: Number(priority),
        components_json,
        is_active: Boolean(isActive),
      };

      if (editingId) {
        await adminEditRule(editingId, payload);
        showMessage(`Aturan "${name}" berhasil diperbarui.`);
      } else {
        await adminAddRule(payload);
        showMessage(`Aturan baru "${name}" berhasil ditambahkan ke engine rekomendasi.`);
      }
      resetForm();
    } catch (err) {
      showMessage(getApiErrorMessage(err, 'Gagal menyimpan aturan rekomendasi.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (rule) => {
    const ok = await confirmAction({
      title: 'Hapus Aturan Rekomendasi',
      message: `Aturan "${rule.name}" akan dihapus permanen dari database. Lanjutkan?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    try {
      await adminRemoveRule(rule.id);
      showMessage(`Aturan "${rule.name}" berhasil dihapus.`);
    } catch (err) {
      showMessage(getApiErrorMessage(err, 'Gagal menghapus aturan rekomendasi.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            Aturan Rekomendasi (Forward Chaining Engine)
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Kelola aturan komposisi layanan (`/api/admin/recommendation-rules`) yang menyusun rekomendasi paket secara otomatis di server backend.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 bg-primary hover:bg-navy-dark text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-gold-accent" />
          <span>Tambah Aturan Baru</span>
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

      {showForm && (
        <form noValidate onSubmit={handleSave} className="bg-white border-2 border-primary/20 rounded-xl p-6 shadow-md space-y-4 text-xs">
          <h3 className="font-serif text-lg font-bold text-primary border-b pb-2">
            {editingId ? 'Edit Aturan Rekomendasi' : 'Tambah Aturan Rekomendasi Baru'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-1">
              <label className="font-bold text-primary">Kode Aturan *</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="misal: semi_vip"
                className="w-full p-2 rounded border border-slate-border font-mono outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Nama Konfigurasi *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="misal: Semi VIP"
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Slot Prasmanan *</label>
              <input
                type="number"
                min="0"
                max="3"
                value={buffetSlots}
                onChange={(e) => setBuffetSlots(e.target.value)}
                className="w-full p-2 rounded border border-slate-border font-sans tabular-nums font-bold text-primary outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Slot Joglo *</label>
              <input
                type="number"
                min="0"
                max="6"
                value={jogloSlots}
                onChange={(e) => setJogloSlots(e.target.value)}
                className="w-full p-2 rounded border border-slate-border font-sans tabular-nums font-bold text-primary outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-primary">Prioritas Urutan *</label>
              <input
                type="number"
                min="1"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full p-2 rounded border border-slate-border font-sans tabular-nums font-bold text-primary outline-none focus:border-primary"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-5 space-y-1">
              <label className="font-bold text-primary">Deskripsi Konfigurasi</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Penjelasan kombinasi slot layanan..."
                className="w-full p-2 rounded border border-slate-border outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t">
            <label className="inline-flex items-center gap-2 font-semibold text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <span>Aturan Aktif di Engine Rekomendasi</span>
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
                Simpan Aturan
              </button>
            </div>
          </div>
        </form>
      )}

      {/* DATABASE RECOMMENDATION RULES */}
      <div className="bg-white border border-slate-border rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 bg-surface-container border-b flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 font-bold text-primary">
            <Cpu className="w-4 h-4 text-gold-dark" />
            <span>Database Recommendation Rules ({adminRules.length} Aturan Terdaftar)</span>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {adminRules.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-muted">
              Belum ada aturan rekomendasi di database.
            </p>
          ) : (
            adminRules.map((rule) => {
              const comps = parseComponents(rule.components_json);
              return (
                <div key={rule.id} className="p-5 hover:bg-slate-50 transition-colors space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary bg-surface-container px-2 py-0.5 rounded">
                        #{rule.priority} • {rule.code}
                      </span>
                      <h4 className="font-serif font-bold text-primary text-sm sm:text-base">
                        {rule.name}
                      </h4>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          rule.is_active !== false
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {rule.is_active !== false ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditClick(rule)}
                        className="p-1 text-slate-500 hover:text-primary cursor-pointer"
                        title="Edit Aturan"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rule)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Hapus Aturan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {rule.description && (
                    <p className="text-xs text-slate-muted">{rule.description}</p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {comps.map((c, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded bg-surface-container-low border border-slate-border text-xs font-semibold text-primary tabular-nums"
                      >
                        {c.slots} Slot {c.service_code === 'prasmanan' ? 'Prasmanan (Buffet)' : 'Joglo (Gubukan)'}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
