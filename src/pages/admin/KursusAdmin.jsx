import React, { useEffect, useMemo, useState } from 'react';
import { ListChecks } from 'lucide-react';
import AdminResourcePage from './AdminResourcePage';
import PertemuanKursus from './PertemuanKursus';
import { RESOURCE_CONFIGS } from './resources';

const readCourse = () => Number(new URLSearchParams(window.location.search).get('pertemuan')) || null;

/** Data Kursus + detail pertemuan satu kursus (?pertemuan={id kursus}). */
export default function KursusAdmin({ onNavigate }) {
  const [course, setCourse] = useState(readCourse);
  useEffect(() => {
    const onPop = () => setCourse(readCourse());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const config = useMemo(() => ({
    ...RESOURCE_CONFIGS['admin-kursus'],
    rowActions: (r) => [{ icon: ListChecks, label: 'Detail pertemuan', onClick: () => onNavigate('admin-kursus', null, { search: `?pertemuan=${r.id}` }) }],
  }), [onNavigate]);

  return course
    ? <PertemuanKursus key={course} courseId={course} onNavigate={onNavigate} onBack={() => onNavigate('admin-kursus')} />
    : <AdminResourcePage config={config} />;
}
