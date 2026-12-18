import React, { useEffect, useRef, useState } from 'react';
import { Youtube, Instagram, Edit, Save, X, Loader2, Camera, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useAuth } from '../context/AuthContext';

const EMPTY = {
  namaLengkap: '', email: '', noWhatsapp: '', status: '', sekolah: '', alamat: '',
  jenisKelamin: '', tempatLahir: '', tanggalLahir: '', jenjang: '', kelas: '',
  mediaSosial: '', tanggalBergabung: '', foto: null,
};

// Normalise API values (null, "2002-05-15 00:00:00") for the form inputs.
const fromApi = (d) => {
  const out = { ...EMPTY };
  Object.keys(EMPTY).forEach((k) => { if (d?.[k] !== null && d?.[k] !== undefined) out[k] = d[k]; });
  out.tanggalLahir = out.tanggalLahir ? String(out.tanggalLahir).slice(0, 10) : '';
  return out;
};
const show = (v) => (v ? v : '-');
// Empty value in the read-only profile: a muted hint instead of a bare "-".
const val = (v) => (v ? v : <span className="font-normal text-slate-400">Belum diisi</span>);

// Which school/level fields make sense per role (admin has none of them).
const profileFields = (role) => ({
  sekolah: role === 'siswa' || role === 'guru' || role === 'sekolah',
  sekolahLabel: role === 'guru' ? 'Instansi' : 'Sekolah',
  jenjang: role === 'siswa',
  kelas: role === 'siswa',
});

const FOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const FOTO_MAX = 2 * 1024 * 1024;
const initials = (name) => (name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

// Avatar + "Ganti / Hapus foto": POST|DELETE /api/v1/biodata/foto (users.foto_diri).
function FotoProfil({ foto, nama, size = 'lg', onChanged }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null); // { type: 'error'|'ok', text }

  const pick = () => { setMsg(null); inputRef.current?.click(); };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!FOTO_TYPES.includes(file.type)) { setMsg({ type: 'error', text: 'Format foto harus JPG, PNG, atau WEBP.' }); return; }
    if (file.size > FOTO_MAX) { setMsg({ type: 'error', text: 'Ukuran foto maksimal 2 MB.' }); return; }
    const body = new FormData();
    body.append('foto', file);
    setBusy('upload');
    try {
      onChanged(await api.post('/biodata/foto', body));
      setMsg({ type: 'ok', text: 'Foto profil diperbarui.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Gagal mengunggah foto.' });
    } finally { setBusy(''); }
  };

  const remove = async () => {
    if (!window.confirm('Hapus foto profil?')) return;
    setBusy('delete'); setMsg(null);
    try {
      onChanged(await api.delete('/biodata/foto'));
      setMsg({ type: 'ok', text: 'Foto profil dihapus.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Gagal menghapus foto.' });
    } finally { setBusy(''); }
  };

  const box = size === 'lg' ? 'w-48 h-48 border-[8px] text-5xl' : 'w-24 h-24 border-4 text-2xl';
  return (
    <div className="flex flex-col items-center gap-3">
      <div className={`relative ${box} rounded-full border-slate-50 shadow-md bg-slate-100 overflow-hidden flex items-center justify-center`}>
        {foto ? (
          <img src={foto} alt={nama} className="w-full h-full object-cover" />
        ) : (
          <span className="font-bold text-[#7B61FF]">{initials(nama)}</span>
        )}
        {busy === 'upload' && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#6C63FF]" /></div>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={upload} />
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={pick} disabled={!!busy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6C63FF] hover:bg-[#5a52e0] disabled:opacity-60 text-white text-xs font-bold">
          <Camera className="w-3.5 h-3.5" /> {foto ? 'Ganti Foto' : 'Unggah Foto'}
        </button>
        {foto && (
          <button type="button" onClick={remove} disabled={!!busy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 text-xs font-bold">
            {busy === 'delete' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />} Hapus
          </button>
        )}
      </div>
      <p className="text-[11px] text-slate-500">JPG, PNG, atau WEBP, maksimal 2 MB.</p>
      {msg && (
        <p role="status" className={`text-xs ${msg.type === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>{msg.text}</p>
      )}
    </div>
  );
}

// GET/PUT /api/v1/biodata: always the logged-in user's own profile.
export default function Biodata() {
  const [isEditing, setIsEditing] = useState(false);
  const { user, refreshUser } = useAuth();
  const pf = profileFields(user?.role);
  const { data, loading, error, reload, setData } = useApi('/biodata');
  const [formData, setFormData] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // While editing, a new server copy (photo upload) only refreshes the photo, not the typed fields.
  useEffect(() => {
    if (!data) return;
    setFormData((f) => (isEditing ? { ...f, foto: data.foto ?? null } : fromApi(data)));
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const updated = await api.put('/biodata', {
        namaLengkap: formData.namaLengkap,
        noWhatsapp: formData.noWhatsapp || null,
        alamat: formData.alamat || null,
        jenisKelamin: formData.jenisKelamin || null,
        tempatLahir: formData.tempatLahir || null,
        tanggalLahir: formData.tanggalLahir || null,
        mediaSosial: formData.mediaSosial || null,
      });
      setData(updated);
      refreshUser(); // name in the sidebar/header
      setIsEditing(false);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Photo changed: keep unsaved text edits, refresh the photo and the sidebar avatar.
  const handleFotoChanged = (updated) => {
    setData(updated);
    refreshUser();
  };

  const cancelEdit = () => {
    if (data) setFormData(fromApi(data));
    setSaveError('');
    setIsEditing(false);
  };

  if (loading && !data) {
    return (
      <div className="w-full py-20 flex items-center justify-center text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin" /> Memuat biodata...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="max-w-xl mx-auto mt-10 p-5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between gap-3">
        <span>Gagal memuat biodata: {error.message}</span>
        <button onClick={reload} className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-bold">Coba lagi</button>
      </div>
    );
  }

  // =========================================
  // MODE EDIT PROFIL (Sesuai Gambar "Edit Biodata")
  // =========================================
  if (isEditing) {
    return (
      <div className="w-full pb-10 max-w-5xl mx-auto font-sans">
        <h2 className="text-2xl font-bold text-slate-700 text-center mb-8">Edit Biodata</h2>

        <form onSubmit={handleSave} className="space-y-6">
          
          {/* Card 1: Informasi Akun */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-[#6C63FF] font-bold text-sm mb-5">Informasi Akun</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Nama Lengkap</label>
                <input 
                  type="text" name="namaLengkap" value={formData.namaLengkap} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Email</label>
                <input 
                  type="email" name="email" value={formData.email} readOnly
                  className="w-full px-4 py-2.5 rounded-md border border-slate-200 bg-slate-100 text-sm text-slate-700 outline-none cursor-not-allowed"
                />
                <p className="text-[10px] text-slate-400 mt-1">Email dipakai untuk login dan hanya bisa diubah oleh admin.</p>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">No Whatsapp</label>
                <input 
                  type="text" name="noWhatsapp" value={formData.noWhatsapp} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none transition-colors mb-1"
                />
                <p className="text-[10px] text-slate-400">Gunakan Nomor Whatsapp Aktif</p>
              </div>
              {pf.sekolah && (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">{pf.sekolahLabel}</label>
                <input 
                  type="text" name="sekolah" value={formData.sekolah} readOnly placeholder="Diatur oleh admin"
                  className="w-full px-4 py-2.5 rounded-md border border-slate-200 bg-slate-100 text-sm text-slate-700 placeholder:text-slate-400 outline-none cursor-not-allowed"
                />
              </div>
              )}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Alamat</label>
                <textarea 
                  name="alamat" value={formData.alamat} onChange={handleChange} rows="2"
                  className="w-full px-4 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none transition-colors resize-none"
                ></textarea>
              </div>
            </div>
          </div>

          {/* Card 2: Informasi Biodata */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-[#6C63FF] font-bold text-sm mb-5">Informasi Biodata</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Jenis Kelamin</label>
                <select 
                  name="jenisKelamin" value={formData.jenisKelamin} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none"
                >
                  <option value="">- Pilih -</option>
                  {formData.jenisKelamin && !['Laki-laki', 'Perempuan'].includes(formData.jenisKelamin) && (
                    <option value={formData.jenisKelamin}>{formData.jenisKelamin}</option>
                  )}
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Tempat Lahir</label>
                  <input 
                    type="text" name="tempatLahir" value={formData.tempatLahir} onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Tanggal Lahir</label>
                  <input 
                    type="date" name="tanggalLahir" value={formData.tanggalLahir} onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none"
                  />
                </div>
              </div>

              {(pf.jenjang || pf.kelas) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Jenjang</label>
                  <input
                    type="text" name="jenjang" value={formData.jenjang} readOnly placeholder="Diatur oleh admin"
                    className="w-full px-4 py-2.5 rounded-md border border-slate-200 bg-slate-100 text-sm text-slate-700 placeholder:text-slate-400 outline-none cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Kelas</label>
                  <input 
                    type="text" name="kelas" value={formData.kelas} readOnly placeholder="Diatur oleh admin"
                    className="w-full px-4 py-2.5 rounded-md border border-slate-200 bg-slate-100 text-sm text-slate-700 placeholder:text-slate-400 outline-none cursor-not-allowed"
                  />
                </div>
              </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Media Sosial (Instagram/Facebook/LinkedIn)</label>
                <input 
                  type="text" name="mediaSosial" value={formData.mediaSosial} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#6C63FF] outline-none"
                />
              </div>
            </div>
          </div>

          {/* Card: Foto Profil */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-[#6C63FF] font-bold text-sm mb-5">Foto Profil</h3>
            <FotoProfil foto={formData.foto} nama={formData.namaLengkap} size="sm" onChanged={handleFotoChanged} />
          </div>

          {saveError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{saveError}</div>
          )}

          {/* Tombol Aksi */}
          <div className="flex justify-center items-center gap-4 mt-8">
            <button
              type="submit"
              disabled={saving || !formData.namaLengkap.trim()}
              className="px-6 py-2.5 bg-[#8bc34a] hover:bg-[#7cb342] disabled:opacity-60 text-white text-sm font-bold rounded-md transition-colors shadow-sm inline-flex items-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Simpan Perubahan
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={cancelEdit}
              className="px-6 py-2.5 bg-slate-500 hover:bg-slate-600 text-white text-sm font-bold rounded-md transition-colors shadow-sm"
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    );
  }

  // =========================================
  // MODE TAMPILAN PROFIL UTAMA (Sesuai referensi sebelumnya)
  // =========================================
  return (
    <div className="w-full pb-10 max-w-6xl mx-auto font-sans">
      
      {/* HEADER + TOMBOL EDIT */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 mb-2">Profile</h2>
          <p className="text-slate-500 text-sm">View all your profile details here.</p>
        </div>
        <button 
          onClick={() => setIsEditing(true)}
          className="bg-[#7B61FF] hover:bg-[#6C63FF] text-white text-sm font-bold px-6 py-2.5 rounded-xl shadow-sm flex items-center space-x-2 transition-all transform hover:-translate-y-0.5"
        >
          <Edit className="w-4 h-4" />
          <span>Edit Profil</span>
        </button>
      </div>
      <div className="w-full border-b border-dashed border-slate-200 mb-6"></div>

      {/* KONTEN UTAMA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* KOLOM KIRI (Avatar) */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col items-center text-center">
          <h3 className="text-xl font-bold text-slate-800 mb-1">{formData.namaLengkap}</h3>
          <p className="text-sm font-semibold text-emerald-500 mb-8">{user?.role_label || 'Peserta'}</p>

          <FotoProfil foto={formData.foto} nama={formData.namaLengkap} onChanged={handleFotoChanged} />
        </div>

        {/* KOLOM KANAN (Detail Biodata) */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-base font-bold text-slate-800">Bio & other details</h3>
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-8 gap-x-8">
            <div>
              <p className="text-xs text-slate-400 mb-1.5">Email</p>
              <p className="text-sm font-semibold text-slate-800">{formData.email}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1.5">No. WhatsApp</p>
              <p className="text-sm font-semibold text-slate-800">{val(formData.noWhatsapp)}</p>
            </div>
            {pf.sekolah && (
              <div>
                <p className="text-xs text-slate-400 mb-1.5">{pf.sekolahLabel}</p>
                <p className="text-sm font-semibold text-slate-800">{val(formData.sekolah)}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-slate-400 mb-1.5">Status</p>
              <span className={`${formData.status === 'Aktif' ? 'bg-emerald-500' : 'bg-slate-400'} text-white text-[10px] font-bold px-3 py-1 rounded-md`}>
                {show(formData.status)}
              </span>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1.5">Jenis Kelamin</p>
              <p className="text-sm font-semibold text-slate-800">{val(formData.jenisKelamin)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1.5">Tempat, Tanggal Lahir</p>
              <p className="text-sm font-semibold text-slate-800">
                {val([formData.tempatLahir, formData.tanggalLahir].filter(Boolean).join(', '))}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1.5">Alamat</p>
              <p className="text-sm font-semibold text-slate-800 line-clamp-2">{val(formData.alamat)}</p>
            </div>
            {pf.jenjang && (
              <div>
                <p className="text-xs text-slate-400 mb-1.5">Jenjang</p>
                <p className="text-sm font-semibold text-slate-800">{val(formData.jenjang)}</p>
              </div>
            )}
            {pf.kelas && (
              <div>
                <p className="text-xs text-slate-400 mb-1.5">Kelas</p>
                <p className="text-sm font-semibold text-slate-800">{val(formData.kelas)}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-slate-400 mb-1.5">Tanggal Bergabung</p>
              <p className="text-sm font-semibold text-slate-800">{val(formData.tanggalBergabung)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* SOCIAL MEDIA BOTTOM BAR */}
      <div className="bg-white rounded-3xl p-6 px-8 border border-slate-200 shadow-sm mt-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
        <h3 className="text-base font-bold text-slate-800 min-w-[120px]">Social Media</h3>
        {formData.mediaSosial ? (
          <a href={/^https?:\/\//.test(formData.mediaSosial) ? formData.mediaSosial : `https://${formData.mediaSosial}`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#7B61FF] hover:underline break-all">
            {formData.mediaSosial}
          </a>
        ) : (
          <span className="text-sm text-slate-400">Belum diisi</span>
        )}
        <div className="flex items-center space-x-3">
          <a href="#" className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 transition-colors shadow-sm">
            <Youtube className="w-5 h-5" />
          </a>
          <a href="#" className="w-10 h-10 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-500 text-white flex items-center justify-center hover:opacity-90 transition-opacity shadow-sm">
            <Instagram className="w-5 h-5" />
          </a>
          <a href="#" className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center hover:bg-slate-800 transition-colors shadow-sm">
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1z"/>
            </svg>
          </a>
        </div>
      </div>

    </div>
  );
}