import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, UserCircle, BookOpen, FileText, ClipboardList, CheckSquare, Award, Search, ChevronRight,
  ChevronLeft, LogOut, Menu, X, Sun, Moon, Users, Folder, Calendar, UserCheck, Database, GraduationCap,
  CalendarDays, ClipboardCheck, BarChart3, FileBadge, LifeBuoy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import TopbarSearch from './topbar/TopbarSearch';
import NotificationBell from './topbar/NotificationBell';
import ProfileMenu from './topbar/ProfileMenu';

export default function DashboardLayout({ activePage, onNavigate, onLogout, children, role = 'siswa' }) {
  const { user } = useAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDarkTopbar, setIsDarkTopbar] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  // State untuk melacak dropdown menu mana yang sedang terbuka
  const [openMenus, setOpenMenus] = useState({
    absensi: false,
    laporan: false,
    'kursus-sekolah': false
  });

  // ============================================================
  // Data Menu Dinamis Berdasarkan Role
  // ============================================================
  const getSidebarItems = (userRole) => {
    // ---------- ROLE ADMIN ----------
    // Everything stays in the SPA (no link to the Blade admin dashboard).
    if (userRole === 'admin') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'persetujuan-akun', label: 'Persetujuan Akun', icon: UserCheck },
        {
          id: 'grp-master', label: 'Master', icon: Database, hasSubmenu: true,
          subMenus: [
            { id: 'admin-pengguna', label: 'Data Pengguna' },
            { id: 'admin-semester', label: 'Data Semester' },
            { id: 'admin-program', label: 'Data Program' },
            { id: 'admin-kenaikan', label: 'Kenaikan Kelas/Semester' },
            { id: 'admin-pemindahan', label: 'Pemindahan Semester Peserta' },
            { id: 'admin-kategori', label: 'Data Kategori' },
            { id: 'admin-faq', label: 'Data FAQ' },
            { id: 'admin-kelas', label: 'Data Kelas' },
            { id: 'admin-sekolah', label: 'Data Sekolah' },
            { id: 'admin-dokumen', label: 'Dokumen Sekolah' },
            { id: 'admin-infografis', label: 'Infografis' },
          ],
        },
        {
          id: 'grp-course', label: 'Course Management', icon: GraduationCap, hasSubmenu: true,
          subMenus: [
            { id: 'admin-kursus', label: 'Data Kursus' },
            { id: 'admin-projects', label: 'Data Projects' },
          ],
        },
        {
          id: 'grp-activity', label: 'Activity Management', icon: CalendarDays, hasSubmenu: true,
          subMenus: [
            { id: 'admin-kegiatan', label: 'Data Kegiatan' },
            { id: 'admin-mentor-notes', label: 'Mentor Notes' },
          ],
        },
        {
          id: 'grp-attendance', label: 'Attendance Management', icon: ClipboardCheck, hasSubmenu: true,
          subMenus: [{ id: 'admin-absensi', label: 'Data Absensi' }],
        },
        {
          id: 'grp-report', label: 'Report Management', icon: BarChart3, hasSubmenu: true,
          subMenus: [{ id: 'admin-laporan-nilai', label: 'Data Laporan Nilai' }],
        },
        {
          id: 'grp-eraport', label: 'E-Raport', icon: FileBadge, hasSubmenu: true,
          subMenus: [{ id: 'admin-eraport', label: 'E-Raport' }],
        },
        { id: 'admin-sertifikat', label: 'Sertifikat', icon: Award },
        {
          id: 'grp-helpdesk', label: 'Helpdesk Management', icon: LifeBuoy, hasSubmenu: true,
          subMenus: [{ id: 'admin-helpdesk', label: 'Helpdesk' }],
        },
        { id: 'biodata', label: 'Biodata', icon: UserCircle },
      ];
    }

    // ---------- ROLE SEKOLAH ----------
    if (userRole === 'sekolah') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'daftar-peserta', label: 'Daftar Peserta', icon: Users },
        { id: 'biodata', label: 'Biodata', icon: UserCircle },
        { id: 'dokumen-sekolah', label: 'Dokumen Sekolah', icon: Folder },
        {
          id: 'laporan', label: 'Laporan', icon: Calendar, hasSubmenu: true,
          subMenus: [
            { id: 'laporan-nilai', label: 'Laporan Nilai' },
            { id: 'laporan-absensi', label: 'Laporan Absensi Siswa' },
            { id: 'laporan-mentor', label: 'Laporan Harian Mentor' }
          ]
        },
        {
          id: 'kursus-sekolah', label: 'Kursus', icon: BookOpen, hasSubmenu: true,
          subMenus: [
            { id: 'kursus-pic', label: 'Kursus & Pendaftaran' },
            { id: 'silabus', label: 'Silabus' }
          ]
        },
        { id: 'e-raport-peserta', label: 'E-Raport Peserta', icon: FileText }
      ];
    }

    // ---------- ROLE GURU / FASILITATOR ----------
    if (userRole === 'guru') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'biodata', label: 'Biodata', icon: UserCircle },
        { id: 'project', label: 'Project', icon: Folder },
        {
          id: 'absensi', label: 'Kursus', icon: BookOpen, hasSubmenu: true,
          subMenus: [
            { id: 'kursus-saya', label: 'Kursus Saya' },
            { id: 'absen-kegiatan', label: 'Absen Kegiatan' },
            { id: 'absen-kursus', label: 'Absen Kursus' }
          ]
        },
        { id: 'catatan', label: 'Catatan', icon: FileText },
        // E-Raport khusus guru (file terpisah dari siswa)
        { id: 'e-raport-guru', label: 'E-Raport', icon: ClipboardList },
        {
          id: 'laporan', label: 'Laporan', icon: Calendar, hasSubmenu: true,
          subMenus: [
            { id: 'laporan-guru', label: 'Laporan Lengkap' },
            // Laporan Nilai khusus guru: rekap + ekspor per kelas (halaman Blade /rekap-nilai)
            { id: 'laporan-nilai-guru', label: 'Laporan Nilai' },
            { id: 'absensi-siswa', label: 'Absensi Siswa' },
            { id: 'absensi-mentor', label: 'Absensi Mentor' }
          ]
        }
      ];
    }

    // ---------- DEFAULT / ROLE SISWA ----------
    return [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'biodata', label: 'Biodata', icon: UserCircle },
      { id: 'kursus', label: 'Kursus', icon: BookOpen },
      { id: 'materi-tugas', label: 'Materi & Tugas', icon: FileText },
      { id: 'e-raport', label: 'E-Raport Saya', icon: ClipboardList },
      {
        id: 'absensi', label: 'Absensi', icon: CheckSquare, hasSubmenu: true,
        subMenus: [
          { id: 'riwayat-absensi', label: 'Riwayat Absensi' },
          { id: 'absen-hari-ini', label: 'Absen Hari Ini' }
        ]
      },
      { id: 'sertifikat', label: 'Sertifikat', icon: Award },
    ];
  };

  const sidebarItems = getSidebarItems(role);
  // Flat list of reachable pages, used by the topbar search ("Halaman" group).
  const menuItems = sidebarItems
    .flatMap((item) => (item.hasSubmenu ? item.subMenus : [item]))
    .filter((item) => !item.href);
  // Search + notifications API serve Siswa, Mentor and Sekolah (not Admin)
  const hasTopbarApi = role !== 'admin';

  // ============================================================
  // Auto-open dropdown jika halaman aktif merupakan sub-menu
  // dan Reset state dropdown saat role berubah
  // ============================================================
  useEffect(() => {
    const newOpenMenus = {};
    sidebarItems.forEach((item) => {
      if (item.hasSubmenu) {
        // Cek apakah salah satu sub-menu-nya sedang aktif
        const subActive = item.subMenus.some(sub => sub.id === activePage);
        newOpenMenus[item.id] = subActive;
      }
    });
    setOpenMenus(newOpenMenus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, activePage]);

  const handleNavClick = (id, hasSubmenu, href) => {
    // Link to a Blade page (e.g. the admin panel): full page load
    if (href) {
      window.location.assign(href);
      return;
    }

    // Jika menu memiliki submenu, toggle state dropdown-nya
    // (sidebar yang diciutkan dibuka dulu supaya sub-menu terlihat)
    if (hasSubmenu) {
      if (isSidebarCollapsed) {
        setIsSidebarCollapsed(false);
        setOpenMenus(prev => ({ ...prev, [id]: true }));
        return;
      }
      setOpenMenus(prev => ({ ...prev, [id]: !prev[id] }));
      return;
    }

    // Jika menu biasa, lakukan navigasi
    onNavigate(id);
    setIsMobileSidebarOpen(false);
  };

  // ============================================================
  // Data Profil Dinamis Berdasarkan User Terautentikasi
  // ============================================================
  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'U';
  };

  const fallbackLabel = role === 'admin'
    ? 'Admin'
    : role === 'sekolah'
    ? 'Admin Sekolah'
    : role === 'guru'
      ? 'Fasilitator/Guru'
      : 'Peserta';

  const profileData = {
    name: user?.name || fallbackLabel,
    email: user?.email || '-',
    initial: getInitials(user?.name || fallbackLabel),
    foto: user?.foto || null,
    roleLabel: user?.role_label || fallbackLabel,
  };

  return (
    <div className="min-h-screen w-full flex bg-[#f0f2f8] text-slate-800 font-sans">

      {/* Sidebar Overlay for Mobile */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* =============== SIDEBAR =============== */}
      <aside className={`
        fixed top-0 left-0 h-full ${isSidebarCollapsed ? 'w-20' : 'w-[270px]'} bg-white z-50
        flex flex-col border-r border-slate-100
        transition-all duration-300 ease-in-out
        lg:translate-x-0 lg:sticky lg:h-screen lg:shrink-0 lg:z-auto
        ${isMobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}
      `}>
        {/* Sidebar Header */}
        <div className="px-5 pt-7 pb-5 flex items-center justify-between">
          {!isSidebarCollapsed && (
            <div className="flex flex-col items-start overflow-hidden">
              <span className="text-[#6C63FF] font-extrabold text-xl tracking-tight">ruanganagata.id</span>
              <span className="text-slate-400 text-[11px] font-medium tracking-wider mt-0.5">Learning Management System</span>
            </div>
          )}
          <button type="button" aria-label="Tutup"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
          >
            <X className="w-5 h-5 flex-shrink-0" />
          </button>
          <button type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            aria-label={isSidebarCollapsed ? 'Lebarkan menu' : 'Ciutkan menu'}
            className={`p-2 rounded-lg hover:bg-slate-100 text-slate-500 hidden lg:flex flex-shrink-0 items-center justify-center ${isSidebarCollapsed ? 'w-full mx-auto' : ''}`}
          >
            {isSidebarCollapsed ? <ChevronRight className="w-5 h-5 flex-shrink-0" /> : <ChevronLeft className="w-5 h-5 flex-shrink-0" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-3 space-y-2 overflow-y-auto hide-scrollbar">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isSubmenuActive = item.hasSubmenu && item.subMenus.some(sub => sub.id === activePage);
            const isActive = activePage === item.id || isSubmenuActive;
            const isDropdownOpen = openMenus[item.id];

            return (
              <div key={item.id}>
                <button type="button"
                  onClick={() => handleNavClick(item.id, item.hasSubmenu, item.href)}
                  title={isSidebarCollapsed ? item.label : undefined}
                  aria-expanded={item.hasSubmenu ? Boolean(isDropdownOpen) : undefined}
                  className={`
                    w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'justify-between px-4'} py-3.5 rounded-xl text-[14px] font-medium
                    transition-all duration-200 group relative
                    ${isActive
                      ? 'bg-gradient-to-r from-[#6C63FF] to-[#8B83FF] text-white shadow-lg shadow-[#6C63FF]/25'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                    }
                  `}
                >
                  <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center w-full' : 'space-x-3'}`}>
                    <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-[#6C63FF]'}`} />
                    {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!isSidebarCollapsed && item.hasSubmenu && (
                    <ChevronRight className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 ${isDropdownOpen ? 'rotate-90' : ''} ${isActive ? 'text-white' : 'text-slate-300'}`} />
                  )}
                </button>

                {/* Submenu Dropdown */}
                {!isSidebarCollapsed && item.hasSubmenu && isDropdownOpen && (
                  <div className="ml-10 mt-1 space-y-1">
                    {item.subMenus.map((sub) => (
                      <button type="button"
                        key={sub.id}
                        onClick={() => { onNavigate(sub.id); setIsMobileSidebarOpen(false); }}
                        className={`w-full text-left px-3 py-2 text-[13px] rounded-lg transition-colors ${
                          activePage === sub.id
                            ? 'text-[#6C63FF] font-bold bg-[#6C63FF]/10'
                            : 'text-slate-500 hover:text-[#6C63FF] hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-[18px] mr-2 leading-none">•</span>
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="px-4 pb-6 pt-2">
          {!isSidebarCollapsed && (
            <div className="bg-gradient-to-br from-[#6C63FF]/10 to-[#8B83FF]/10 rounded-2xl p-4 mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full flex-shrink-0 bg-gradient-to-br from-[#6C63FF] to-[#8B83FF] flex items-center justify-center text-white font-bold text-sm shadow-lg overflow-hidden">
                  {profileData.foto ? (
                    <img src={profileData.foto} alt={profileData.name} className="w-full h-full object-cover" />
                  ) : (
                    profileData.initial
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-700 truncate">{profileData.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">{profileData.email}</p>
                </div>
              </div>
            </div>
          )}
          <button type="button"
            onClick={onLogout}
            className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-4'} py-3 rounded-xl text-[14px] font-medium text-red-400 hover:bg-red-50 hover:text-red-500 transition-all`}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!isSidebarCollapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* =============== MAIN CONTENT AREA =============== */}
      <div className={`flex-1 flex flex-col min-h-screen w-full transition-all duration-300 ${isSidebarCollapsed ? 'lg:w-[calc(100%-80px)]' : 'lg:w-[calc(100%-270px)]'}`}>

        {/* Top Header */}
        <header className="w-full bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center space-x-4 flex-1">
            <button aria-label="Buka menu" type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            {hasTopbarApi && (
              <TopbarSearch
                menuItems={menuItems}
                onNavigate={onNavigate}
                className="w-full max-w-md hidden sm:block"
              />
            )}
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3">
            {hasTopbarApi && <button type="button"
              onClick={() => setIsMobileSearchOpen((v) => !v)}
              className="sm:hidden p-2.5 rounded-xl hover:bg-slate-100 text-slate-400 transition-colors"
              aria-label="Cari"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>}
            <button type="button"
              onClick={() => setIsDarkTopbar(!isDarkTopbar)}
              className="p-2.5 rounded-xl hover:bg-slate-100 text-slate-400 transition-colors hidden sm:flex items-center justify-center"
            >
              {isDarkTopbar ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />}
            </button>
            {hasTopbarApi && <NotificationBell onNavigate={onNavigate} />}
            <ProfileMenu
              profile={profileData}
              sekolah={user?.sekolah?.nama}
              onNavigate={onNavigate}
              onLogout={onLogout}
            />
          </div>
        </header>

        {hasTopbarApi && isMobileSearchOpen && (
          <div className="sm:hidden sticky top-[73px] z-30 bg-white border-b border-slate-100 px-4 py-3">
            <TopbarSearch
              menuItems={menuItems}
              onNavigate={onNavigate}
              autoFocus
              onDone={() => setIsMobileSearchOpen(false)}
            />
          </div>
        )}

        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          {role === 'sekolah' && user && !user.sekolah && (
            <div role="status" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-semibold">Akun sekolah belum terhubung dengan data sekolah</p>
              <p className="mt-1">
                Data peserta, laporan, dan e-raport akan tampil kosong, dan unggah dokumen dinonaktifkan,
                sampai admin menautkan akun ini ke sekolah (Panel Admin &rarr; Data Sekolah &rarr; PIC).
              </p>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}