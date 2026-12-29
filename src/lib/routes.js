export const SPA_BASE_PATH = '/app';

export const PUBLIC_PAGES = ['home', 'faq', 'testimonials', 'login', 'signup', 'lupa-password', 'reset-password', 'verifikasi-email', 'verifikasi-sertifikat'];

export const SHARED_DASHBOARD_PAGES = ['dashboard', 'biodata'];

export const ROLE_PAGES = {
  // Admin: the whole admin panel lives in the SPA (ids are prefixed so they never clash
  // with pages of other roles). 'kelola-data' stays as an alias for old links.
  admin: [
    ...SHARED_DASHBOARD_PAGES,
    'persetujuan-akun',
    'admin-pengguna', 'admin-semester', 'admin-program', 'admin-kenaikan', 'admin-pemindahan',
    'admin-kategori', 'admin-faq', 'admin-kelas', 'admin-sekolah', 'admin-dokumen', 'admin-infografis',
    'admin-kursus', 'admin-projects', 'admin-sertifikat',
    'admin-kegiatan', 'admin-mentor-notes',
    'admin-absensi',
    'admin-laporan-nilai',
    'admin-eraport',
    'admin-helpdesk',
    'kelola-data',
  ],
  siswa: [
    ...SHARED_DASHBOARD_PAGES,
    'kursus',
    'materi-tugas',
    'e-raport',
    'riwayat-absensi',
    'absen-hari-ini',
    'sertifikat',
  ],
  sekolah: [
    ...SHARED_DASHBOARD_PAGES,
    'daftar-peserta',
    'dokumen-sekolah',
    'laporan-nilai',
    'laporan-absensi',
    'laporan-mentor',
    'kursus-pic',
    'silabus',
    'e-raport-peserta',
  ],
  guru: [
    ...SHARED_DASHBOARD_PAGES,
    'project',
    'catatan',
    'absen-kursus',
    'absen-kegiatan',
    'kursus-saya',
    'absensi-siswa',
    'absensi-mentor',
    'e-raport-guru',
    'laporan-nilai-guru',
    'laporan-guru',
  ],
};

export const ALL_DASHBOARD_PAGES = Array.from(
  new Set(Object.values(ROLE_PAGES).flat())
);

export const ALL_VALID_PAGES = Array.from(
  new Set([...PUBLIC_PAGES, ...ALL_DASHBOARD_PAGES])
);

/** Pages with their own address outside /app. */
const CUSTOM_PATHS = { 'laporan-guru': '/dashboard/guru/laporan', 'admin-sertifikat': '/dashboard/admin/certificates' };

/**
 * Parse window.location.pathname into a known page key.
 */
export function pageFromPathname(pathname = '/') {
  let clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === SPA_BASE_PATH || clean === '/') {
    return 'home';
  }
  const custom = Object.keys(CUSTOM_PATHS).find((page) => CUSTOM_PATHS[page] === clean);
  if (custom) return custom;
  if (clean.startsWith(`${SPA_BASE_PATH}/`)) {
    clean = clean.slice(SPA_BASE_PATH.length + 1);
  } else if (clean.startsWith('/')) {
    clean = clean.slice(1);
  }

  const [firstSegment, second] = clean.split('/');
  // Admin modules: /app/admin/kursus (the older /app/admin-kursus still works)
  if (firstSegment === 'admin') {
    return ALL_VALID_PAGES.includes(`admin-${second}`) ? `admin-${second}` : 'dashboard';
  }
  return ALL_VALID_PAGES.includes(firstSegment) ? firstSegment : 'home';
}

/**
 * Convert a page key into its SPA URL path under /app/*.
 */
export function pathnameForPage(page) {
  if (!page || page === 'home') return SPA_BASE_PATH;
  return CUSTOM_PATHS[page] || `${SPA_BASE_PATH}/${page.replace(/^admin-/, 'admin/')}`;
}

/**
 * Check whether the given role is allowed to access a page.
 */
export function canRoleAccessPage(role, page) {
  if (PUBLIC_PAGES.includes(page)) return true;
  if (!role || !ROLE_PAGES[role]) return false;
  return ROLE_PAGES[role].includes(page);
}
