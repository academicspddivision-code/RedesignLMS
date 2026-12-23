import React, { useCallback, useEffect, useState } from 'react';
import logoAsn from './logo-asn.webp';
import logoAnagata from './logo-anagata-academy.webp';
import logoCodingmu from './logo-codingmu.webp';
import { ChevronDown, Loader2, Menu, X } from 'lucide-react';

import DashboardLayout from './components/DashboardLayout';
import { useAuth } from './context/AuthContext';
import {
  ALL_DASHBOARD_PAGES,
  canRoleAccessPage,
  pageFromPathname,
  pathnameForPage,
} from './lib/routes';

// --- Import Halaman Dashboard Admin ---
import DashboardAdmin from './pages/DashboardAdmin';
import PersetujuanAkun from './pages/PersetujuanAkun';
import AdminResourcePage from './pages/admin/AdminResourcePage';
import { RESOURCE_CONFIGS } from './pages/admin/resources';
import KenaikanSemester from './pages/admin/KenaikanSemester';
import PemindahanSemester from './pages/admin/PemindahanSemester';
import KursusAdmin from './pages/admin/KursusAdmin';
import SertifikatAdmin from './pages/admin/SertifikatAdmin';
import RekapAbsensi from './pages/admin/RekapAbsensi';
import Infografis from './pages/admin/Infografis';
import MentorNotes from './pages/admin/MentorNotes';
import LaporanNilaiAdmin from './pages/admin/LaporanNilaiAdmin';
import ERaportAdmin from './pages/admin/ERaportAdmin';

// --- Import Halaman Dashboard Siswa ---
import DashboardHome from './pages/DashboardHome';
import Biodata from './pages/Biodata';
import Kursus from './pages/Kursus';
import MateriTugas from './pages/MateriTugas';
import ERaport from './pages/ERaport';
import Sertifikat from './pages/Sertifikat';
import RiwayatAbsensi from './pages/RiwayatAbsensi';
import AbsenHariIni from './pages/AbsenHariIni';

// --- Import Halaman Dashboard Sekolah ---
import DashboardSekolah from './pages/DashboardSekolah';
import DaftarPeserta from './pages/DaftarPeserta';
import DokumenSekolah from './pages/DokumenSekolah';
import LaporanNilai from './pages/LaporanNilai';
import LaporanAbsensi from './pages/LaporanAbsensi';
import LaporanMentor from './pages/LaporanMentor';
import Silabus from './pages/Silabus';
import ERaportPeserta from './pages/ERaportPeserta';

// --- Import Halaman Dashboard Guru/Fasilitator ---
import DashboardGuru from './pages/DashboardGuru';
import Project from './pages/Project';
import Catatan from './pages/Catatan';
import AbsenKursus from './pages/AbsenKursus';   // /app/absen-kursus: absen mengajar mentor sendiri
import AbsenKegiatan from './pages/AbsenKegiatan';
import KursusSaya from './pages/KursusSaya';     // /app/kursus-saya: kelas mentor (absen siswa, nilai, tugas)
import AbsensiSiswa from './pages/AbsensiSiswa';
import AbsensiMentor from './pages/AbsensiMentor';
import ERaportGuru from './pages/ERaportGuru';
import LaporanNilaiGuru from './pages/LaporanNilaiGuru';

// --- Import Halaman Utama & Auth ---
import HomePage from './pages/HomePage';
import FaqPage from './pages/FaqPage';
import TestimonialsPage from './pages/TestimonialsPage';
import VerifikasiSertifikat from './pages/VerifikasiSertifikat';
import SignUp from './pages/SignUp';
import Login from './pages/Login';

/** Old /app/kelola-data?tab=... links: open the matching admin module instead. */
function KelolaDataAlias({ navigateTo }) {
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    navigateTo(`admin-${['sekolah', 'kursus'].includes(tab) ? tab : 'pengguna'}`, null, { replace: true });
  }, [navigateTo]);
  return null;
}

export default function App() {
  const { user, role: authRole, isAuthenticated, initializing, logout } = useAuth();

  const [currentPage, setCurrentPage] = useState(() =>
    typeof window !== 'undefined' ? pageFromPathname(window.location.pathname) : 'home'
  );
  const [intendedPage, setIntendedPage] = useState(null);

  const [isCourseOpen, setIsCourseOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // search: query string of the target page, e.g. '?course_id=12' (admin pages keep their state there)
  const navigateTo = useCallback((page, _roleOverride = null, { replace = false, search = '' } = {}) => {
    setCurrentPage(page);
    setIsMobileMenuOpen(false);
    setIsMobileSidebarOpen(false);

    if (typeof window !== 'undefined') {
      const targetPath = pathnameForPage(page);
      if (window.location.pathname !== targetPath) {
        window.history[replace ? 'replaceState' : 'pushState']({ page }, '', targetPath + search);
      } else if (window.location.search !== search) {
        // Same page, other sub-view (e.g. sidebar click while a detail is open): tell the page
        window.history[replace ? 'replaceState' : 'pushState']({ page }, '', targetPath + search);
        window.dispatchEvent(new PopStateEvent('popstate', { state: { page } }));
      }
    }
  }, []);

  // Sync browser Back/Forward buttons with SPA state.
  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(pageFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const isAuthPage = ['login', 'signup'].includes(currentPage);
  const isDashboardPage = ALL_DASHBOARD_PAGES.includes(currentPage);

  // Enforce session & role guards once auth state is known.
  useEffect(() => {
    if (initializing && !user) return;

    // Unverified user: redirect to Laravel email verification notice.
    if (user && !user.verified && isDashboardPage) {
      window.location.assign('/verify-email');
      return;
    }

    // Karyawan (4) has no React UI; redirect to its Blade home.
    // Not from the login page: there they can log out or sign in as another account.
    if (user && !user.role && user.home && isDashboardPage) {
      window.location.assign(user.home);
      return;
    }

    if (!isAuthenticated && isDashboardPage) {
      setIntendedPage(currentPage);
      navigateTo('login', null, { replace: true });
      return;
    }

    if (isAuthenticated && currentPage === 'login') {
      const destination =
        intendedPage && canRoleAccessPage(authRole, intendedPage) ? intendedPage : 'dashboard';
      setIntendedPage(null);
      navigateTo(destination, null, { replace: true });
      return;
    }

    if (isAuthenticated && isDashboardPage && !canRoleAccessPage(authRole, currentPage)) {
      navigateTo('dashboard', null, { replace: true });
    }
  }, [
    initializing,
    user,
    authRole,
    isAuthenticated,
    isDashboardPage,
    currentPage,
    intendedPage,
    navigateTo,
  ]);

  const handleLogout = async () => {
    await logout();
    setIntendedPage(null);
    navigateTo('login', null, { replace: true });
  };

  const handleLoginSuccess = (loggedInUser) => {
    const resolvedRole = loggedInUser?.role;
    const target =
      intendedPage && canRoleAccessPage(resolvedRole, intendedPage) ? intendedPage : 'dashboard';
    setIntendedPage(null);
    navigateTo(target, null, { replace: true });
  };

  const userRole = authRole || 'siswa';
  const showMainNav = !isAuthPage && !isDashboardPage;

  if (initializing && !user && isDashboardPage) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#f0f2f8] font-sans">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-[#6C63FF]" />
          <p className="text-sm font-semibold">Memeriksa sesi...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-[#f0f2f8] font-sans">
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {showMainNav && (
        <>
          <div className="fixed top-0 right-0 w-3/4 h-screen bg-gradient-to-bl from-green-300/30 via-cyan-200/30 to-transparent rounded-bl-[200px] -z-10 pointer-events-none"></div>
          <div className="fixed -left-32 top-32 w-96 h-96 bg-pink-300/20 rounded-full blur-3xl -z-10 pointer-events-none"></div>

          <div className="w-full pt-4 md:pt-6 px-4 md:px-8 lg:px-10 flex justify-center absolute top-0 z-50 pointer-events-none">
            <nav className="w-full max-w-7xl bg-white rounded-full shadow-xl shadow-slate-200/50 px-4 md:px-6 lg:px-8 py-3.5 flex items-center justify-between border border-slate-100 pointer-events-auto transition-all">
              <div className="flex items-center space-x-7 md:space-x-10 pl-2">
                <img src={logoAsn} alt="Logo ASN" className="h-8 md:h-10 w-auto object-contain scale-110" />
                <img src={logoAnagata} alt="Logo Anagata Academy" className="h-8 md:h-10 w-auto object-contain scale-[2.7]" />
                <img src={logoCodingmu} alt="Logo Codingmu" className="h-8 md:h-10 w-auto object-contain scale-125" />
              </div>

              {/* NAVIGASI UTAMA */}
              <div className="hidden lg:flex items-center space-x-8 text-base font-semibold text-slate-700">
                <button onClick={() => navigateTo('home')} className={`transition-colors ${currentPage === 'home' ? 'text-orange-500 font-bold' : 'hover:text-orange-500'}`}>Home</button>

                {/* Dropdown Course */}
                <div className="relative group">
                  <button
                    className="flex items-center space-x-1 hover:text-orange-500 transition-colors py-2"
                    onClick={() => setIsCourseOpen(!isCourseOpen)}
                    onMouseEnter={() => setIsCourseOpen(true)}
                    onMouseLeave={() => setIsCourseOpen(false)}
                  >
                    <span>Course</span>
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <div
                    className={`absolute top-full left-0 mt-1 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden transition-all duration-200 origin-top-left z-50 ${isCourseOpen ? 'scale-100 opacity-100 visible' : 'scale-95 opacity-0 invisible'}`}
                    onMouseEnter={() => setIsCourseOpen(true)}
                    onMouseLeave={() => setIsCourseOpen(false)}
                  >
                    <div className="py-2 text-left">
                      <a href="/koding-ka25" className="block px-5 py-3 text-sm font-medium hover:bg-orange-50 hover:text-orange-600 transition-colors">Inovasi Digital Empat Pilar MPR RI</a>
                      <a href="/koding-ka25" className="block px-5 py-3 text-sm font-medium hover:bg-orange-50 hover:text-orange-600 transition-colors">Koding-KA 2025</a>
                      <a href="/kka-paud" className="block px-5 py-3 text-sm font-medium hover:bg-orange-50 hover:text-orange-600 transition-colors">Koding - Ka PAUD</a>
                    </div>
                  </div>
                </div>

                <button onClick={() => navigateTo('testimonials')} className={`transition-colors ${currentPage === 'testimonials' ? 'text-orange-500 font-bold' : 'hover:text-orange-500'}`}>Testimonials</button>
                <button onClick={() => navigateTo('faq')} className={`transition-colors ${currentPage === 'faq' ? 'text-orange-500 font-bold' : 'hover:text-orange-500'}`}>Faq</button>
              </div>

              <div className="flex items-center space-x-3 md:space-x-4">
                <div className="hidden sm:flex items-center space-x-3 md:space-x-4">
                  {isAuthenticated ? (
                    <button
                      onClick={() => navigateTo('dashboard')}
                      className="px-5 md:px-7 py-2.5 md:py-3 rounded-full bg-[#0F2850] hover:bg-[#1a386d] text-white text-sm font-bold shadow-lg shadow-[#0F2850]/30 transition-all transform hover:-translate-y-0.5"
                    >
                      Dashboard
                    </button>
                  ) : (
                    <>
                      <button onClick={() => navigateTo('login')} className="text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors px-3 py-2">Log In</button>
                      <button onClick={() => navigateTo('signup')} className="px-5 md:px-7 py-2.5 md:py-3 rounded-full bg-[#0F2850] hover:bg-[#1a386d] text-white text-sm font-bold shadow-lg shadow-[#0F2850]/30 transition-all transform hover:-translate-y-0.5">Sign Up</button>
                    </>
                  )}
                </div>

                <button
                  className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors pointer-events-auto"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                >
                  {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>
            </nav>
          </div>

          {/* Mobile Menu Dropdown */}
          {isMobileMenuOpen && (
            <div className="absolute top-24 left-4 right-4 bg-white rounded-3xl shadow-2xl border border-slate-100 z-40 p-5 lg:hidden animate-in slide-in-from-top-4 fade-in duration-200">
              <div className="flex flex-col space-y-3 text-left">
                <button onClick={() => navigateTo('home')} className="text-sm font-bold text-slate-700 p-3 hover:bg-slate-50 rounded-xl text-left">Home</button>
                <div className="flex flex-col space-y-2 p-3 bg-slate-50 rounded-2xl">
                  <span className="text-sm font-bold text-slate-700">Courses</span>
                  <a href="/koding-ka25" className="text-sm text-slate-500 pl-3 py-1 hover:text-orange-500">Inovasi Digital Empat Pilar MPR RI</a>
                  <a href="/koding-ka25" className="text-sm text-slate-500 pl-3 py-1 hover:text-orange-500">Koding-KA 2025</a>
                  <a href="/kka-paud" className="text-sm text-slate-500 pl-3 py-1 hover:text-orange-500">Koding - Ka PAUD</a>
                </div>
                <button onClick={() => navigateTo('testimonials')} className="text-sm font-bold text-slate-700 p-3 hover:bg-slate-50 rounded-xl text-left">Testimonials</button>
                <button onClick={() => navigateTo('faq')} className="text-sm font-bold text-slate-700 p-3 hover:bg-slate-50 rounded-xl text-left">Faq</button>
                <div className="border-t border-slate-100 pt-4 flex flex-col sm:hidden space-y-3">
                  {isAuthenticated ? (
                    <button onClick={() => navigateTo('dashboard')} className="py-3.5 rounded-full bg-[#0F2850] text-white text-sm font-bold text-center">Dashboard</button>
                  ) : (
                    <>
                      <button onClick={() => navigateTo('login')} className="text-sm font-bold text-blue-600 text-center py-2">Log In</button>
                      <button onClick={() => navigateTo('signup')} className="py-3.5 rounded-full bg-[#0F2850] text-white text-sm font-bold text-center">Sign Up</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Konten Halaman */}
      <div className={showMainNav ? "w-full pt-28 md:pt-36" : "w-full"}>
        {currentPage === 'home' && <HomePage />}
        {currentPage === 'faq' && <FaqPage />}
        {currentPage === 'testimonials' && <TestimonialsPage />}
        {currentPage === 'verifikasi-sertifikat' && <VerifikasiSertifikat />}

        {currentPage === 'login' && (
          <Login navigateTo={navigateTo} onLoginSuccess={handleLoginSuccess} />
        )}
        {currentPage === 'signup' && <SignUp navigateTo={navigateTo} />}

        {isDashboardPage && isAuthenticated && (
          <DashboardLayout activePage={currentPage} onNavigate={navigateTo} onLogout={handleLogout} role={userRole}>
            {(() => {
              switch (currentPage) {
                // ================= HALAMAN DASHBOARD UTAMA =================
                case 'dashboard':
                  if (userRole === 'admin') return <DashboardAdmin onNavigate={navigateTo} />;
                  if (userRole === 'sekolah') return <DashboardSekolah onNavigate={navigateTo} />;
                  if (userRole === 'guru') return <DashboardGuru />;
                  return <DashboardHome onOpenCourse={() => navigateTo('materi-tugas')} />;

                // ================= HALAMAN BERSAMA (semua role) =================
                case 'biodata': return <Biodata />;

                // ================= ADMIN =================
                case 'persetujuan-akun': return <PersetujuanAkun />;
                case 'kelola-data': return <KelolaDataAlias navigateTo={navigateTo} />;
                case 'admin-kursus': return <KursusAdmin onNavigate={navigateTo} />;
                case 'admin-sertifikat': return <SertifikatAdmin />;
                case 'admin-absensi': return <RekapAbsensi onNavigate={navigateTo} />;
                case 'admin-kenaikan': return <KenaikanSemester />;
                case 'admin-pemindahan': return <PemindahanSemester />;
                case 'admin-infografis': return <Infografis />;
                case 'admin-mentor-notes': return <MentorNotes />;
                case 'admin-laporan-nilai': return <LaporanNilaiAdmin />;
                case 'admin-eraport': return <ERaportAdmin />;

                // ================= HALAMAN SISWA =================
                case 'kursus': return <Kursus onNavigate={navigateTo} />;
                case 'e-raport': return <ERaport />;
                case 'materi-tugas': return <MateriTugas />;
                case 'riwayat-absensi': return <RiwayatAbsensi />;
                case 'absen-hari-ini': return <AbsenHariIni />;
                case 'sertifikat': return <Sertifikat onNavigate={navigateTo} />;

                // ================= HALAMAN SEKOLAH =================
                case 'daftar-peserta': return <DaftarPeserta onNavigate={navigateTo} />;
                case 'laporan-nilai': return <LaporanNilai />;
                case 'dokumen-sekolah': return <DokumenSekolah />;
                case 'laporan-absensi': return <LaporanAbsensi />;
                case 'laporan-mentor': return <LaporanMentor />;
                case 'silabus': return <Silabus />;
                case 'e-raport-peserta': return <ERaportPeserta />;

                // ================= HALAMAN GURU / FASILITATOR =================
                case 'project': return <Project />;
                case 'catatan': return <Catatan />;
                case 'kursus-saya': return <KursusSaya />;
                case 'absen-kursus': return <AbsenKursus />;
                case 'absen-kegiatan': return <AbsenKegiatan />;
                case 'absensi-siswa': return <AbsensiSiswa />;
                case 'absensi-mentor': return <AbsensiMentor onNavigate={navigateTo} />;
                case 'e-raport-guru': return <ERaportGuru />;
                case 'laporan-nilai-guru': return <LaporanNilaiGuru />;

                default:
                  // Admin table modules (Data Pengguna, Data Kursus, ...): one generic page per config
                  if (RESOURCE_CONFIGS[currentPage]) return <AdminResourcePage key={currentPage} config={RESOURCE_CONFIGS[currentPage]} />;
                  return <div className="p-8">Halaman tidak ditemukan.</div>;
              }
            })()}
          </DashboardLayout>
        )}
      </div>
    </div>
  );
}
