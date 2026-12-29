import React, { useState } from 'react';
import { FolderKanban, Upload, FileSpreadsheet, FileText, Download, Trash2, CheckCircle2, Info, AlertCircle } from 'lucide-react';

import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import ApiState from '../components/ApiState';
import Halaman from '../components/Halaman';
function DokumenSekolahView({ apiData, reload }) {
  // Current session user (the page-load data in window.__LMS__ is stale after an SPA login).
  const { user } = useAuth();
  const [selectedJenis, setSelectedJenis] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  // Dokumen sekolah (tabel school_documents), dari GET /api/v1/sekolah/dokumen
  const [dokumenList, setDokumenList] = useState(apiData.documents);
  const documentTypes = apiData.types; // { ktp_kepsek: 'KTP Kepala Sekolah', ... }
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  // POST /api/v1/sekolah/dokumen (same rules as SchoolDocumentController@store)
  const handleUpload = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    if (!selectedJenis) {
      setErrorMessage('Silakan pilih jenis dokumen terlebih dahulu!');
      return;
    }
    if (!selectedFile) {
      setErrorMessage('Silakan pilih file yang akan diunggah!');
      return;
    }

    const form = new FormData();
    form.append('document_type', selectedJenis);
    form.append('document_file', selectedFile);
    setUploading(true);
    try {
      const res = await api.post('/sekolah/dokumen', form);
      setDokumenList(res.documents);
      setSuccessMessage(`Berhasil mengunggah dokumen: ${documentTypes[selectedJenis]}`);
      setSelectedJenis('');
      setSelectedFile(null);
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id, jenis) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus dokumen "${jenis}"?`)) return;
    try {
      const res = await api.delete(`/sekolah/dokumen/${id}`);
      setDokumenList(res.documents);
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  return (
    <div className="w-full pb-16 animate-in fade-in duration-300 font-sans">
      
      {/* HEADER SECTION */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 flex items-center gap-3">
            <FolderKanban className="w-8 h-8 text-[#7B61FF]" /> Manajemen Dokumen Sekolah
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {user?.sekolah?.nama ?? 'Sekolah'} • Unggah dokumen legalitas dan template daftar peserta kursus.
          </p>
        </div>
      </div>

      {/* NOTIFIKASI BERHASIL */}
      {successMessage && (
        <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-700 px-5 py-4 rounded-2xl flex items-center gap-3 shadow-sm animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span className="text-sm font-medium">{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="mb-6 bg-rose-50 border border-rose-200 text-rose-700 px-5 py-4 rounded-2xl flex items-center gap-3 shadow-sm">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span className="text-sm font-medium">{errorMessage}</span>
        </div>
      )}

      {/* GRID ATAS: FORM UNGGAH & TEMPLATE EXCEL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        
        {/* Form Unggah (2 Kolom) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#7B61FF]" /> Unggah Dokumen Sekolah
              </h3>
              <div className="relative group cursor-pointer">
                <Info className="w-4 h-4 text-slate-400 hover:text-[#7B61FF]" />
                <div className="absolute bottom-full right-0 mb-2 w-56 p-2.5 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none shadow-xl">
                  Format file yang didukung: PDF, JPG, PNG, XLS, XLSX (Maksimal 5MB).
                </div>
              </div>
            </div>

            <form onSubmit={handleUpload} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Jenis Dokumen</label>
                <select 
                  value={selectedJenis}
                  onChange={(e) => setSelectedJenis(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7B61FF]/20 focus:border-[#7B61FF] transition-all cursor-pointer"
                >
                  <option value="">-- Pilih Jenis Dokumen --</option>
                  {Object.entries(documentTypes).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Pilih File (Maksimal 5MB)</label>
                <div className="flex items-center gap-3">
                  <label className="flex-1 flex items-center justify-between px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl cursor-pointer hover:bg-slate-100/80 transition-all group">
                    <span className="text-sm text-slate-500 truncate font-medium">
                      {selectedFile ? selectedFile.name : 'Belum ada file dipilih...'}
                    </span>
                    <span className="bg-[#7B61FF]/10 group-hover:bg-[#7B61FF] text-[#7B61FF] group-hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-colors">
                      Browse File
                    </span>
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png,.xls,.xlsx" onChange={handleFileChange} className="hidden" />
                  </label>
                </div>
                <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Mengunggah jenis dokumen yang sama akan memperbarui file sebelumnya.
                </p>
              </div>

              <button
                type="submit" disabled={uploading}
                className="w-full bg-[#7B61FF] hover:bg-[#684be3] disabled:opacity-60 text-white py-3.5 rounded-2xl text-sm font-bold shadow-lg shadow-[#7B61FF]/25 transition-all flex items-center justify-center gap-2 mt-2"
              >
                <Upload className="w-4 h-4" /> {uploading ? 'Mengunggah…' : 'Unggah Dokumen Sekarang'}
              </button>
            </form>
          </div>
        </div>

        {/* Panel Unduh Template (1 Kolom) */}
        <div className="bg-gradient-to-br from-[#00BCD4] to-[#0097A7] rounded-3xl p-6 sm:p-8 text-white shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mb-6 shadow-sm">
              <FileSpreadsheet className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-bold mb-3">Template Daftar Peserta</h3>
            <p className="text-white/90 text-xs leading-relaxed mb-6">
              Unduh template Excel resmi untuk mendaftarkan peserta kursus massal. Pastikan format kolom tidak diubah.
            </p>
          </div>

          <div className="relative z-10">
            {/* Existing Blade route: SchoolDocumentController@downloadParticipantTemplate */}
            <a
              href="/sekolah/documents/download-participant-template"
              className="w-full bg-white text-[#0097A7] hover:bg-slate-50 py-3.5 rounded-2xl text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" /> Unduh Template Excel
            </a>
            <p className="text-[10px] text-white/80 text-center mt-3">
              Format tanggal: YYYY-MM-DD • Gender: Pria/Wanita
            </p>
          </div>
        </div>

      </div>

      {/* SECTION BAWAH: TABEL DOKUMEN YANG TELAH DIUNGGAH */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-slate-800 text-lg">Dokumen & Peserta yang Diunggah</h3>
            <p className="text-xs text-slate-400 mt-0.5">Daftar file arsip sekolah yang tersimpan di sistem.</p>
          </div>
          <span className="bg-indigo-50 text-[#7B61FF] px-3 py-1 rounded-xl text-xs font-bold">
            {dokumenList.length} File Tersimpan
          </span>
        </div>

        {/* Tabel Data */}
        <Halaman rows={dokumenList}>{(tampil) => (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Jenis Dokumen</th>
                  <th className="py-4 px-6">Nama File</th>
                  <th className="py-4 px-6">Ukuran</th>
                  <th className="py-4 px-6">Tanggal Unggah</th>
                  <th className="py-4 px-6">Diunggah Oleh</th>
                  <th className="py-4 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {dokumenList.length > 0 ? (
                  tampil.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="py-4 px-6 font-bold text-slate-800 flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-[#7B61FF] shrink-0" />
                        {doc.jenis}
                      </td>
                      <td className="py-4 px-6 text-blue-600 font-medium underline cursor-pointer truncate max-w-[200px]">
                        <a href={doc.downloadUrl} target="_blank" rel="noreferrer">{doc.namaFile}</a>
                      </td>
                      <td className="py-4 px-6 text-slate-500 text-xs font-medium">{doc.ukuran}</td>
                      <td className="py-4 px-6 text-slate-500 text-xs">{doc.tanggal}</td>
                      <td className="py-4 px-6">
                        <span className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg text-xs font-medium">
                          {doc.oleh}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2">
                        <a
                          href={doc.downloadUrl}
                          className="p-2 bg-slate-100 hover:bg-[#7B61FF] hover:text-white text-slate-600 rounded-xl transition-colors inline-flex items-center justify-center"
                          title="Unduh File"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <button type="button" aria-label="Hapus Dokumen" 
                          onClick={() => handleDelete(doc.id, doc.jenis)}
                          className="p-2 bg-rose-50 hover:bg-rose-500 hover:text-white text-rose-500 rounded-xl transition-colors inline-flex items-center justify-center"
                          title="Hapus Dokumen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="py-16 text-center text-slate-400 text-sm">
                      Belum ada dokumen yang diunggah.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}</Halaman>
      </div>

    </div>
  );
}

// Loads /sekolah/dokumen (Laravel API) and hands it to the page as `apiData`.
export default function DokumenSekolah(props) {
  const { data, loading, error, reload } = useApi('/sekolah/dokumen');
  if (!data && (loading || error)) return <ApiState loading={loading} error={error} reload={reload} />;
  return <DokumenSekolahView {...props} apiData={data} reload={reload} />;
}
