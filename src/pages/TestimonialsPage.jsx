import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function TestimonialsPage({ onMulai }) {
  const [currentTestimonial, setCurrentTestimonial] = useState(0);

  const testimonials = [
    {
      text: "Platform ini benar-benar mengubah cara saya dalam belajar coding. Sebelumnya, saya sering kehilangan fokus, namun sekarang saya bisa belajar dengan terstruktur dan melihat progres nyata setiap minggunya.",
      author: "Adit ",
      role: "Siswa kls 2",
      avatar: "https://i.pravatar.cc/150?img=11"
    },
    {
      text: "Ruang Anagata memberikan tim kami sumber daya pembelajaran terbaik. Struktur platformnya sangat intuitif, membuat proses onboarding engineer baru menjadi sangat mudah dan cepat.",
      author: "Sarah",
      role: "Siswa kls 5",
      avatar: "https://i.pravatar.cc/150?img=5"
    },
    {
      text: "Saya sangat menyukai kursus interaktifnya. Antarmukanya elegan dan kontennya sangat berkualitas. Saya sangat merekomendasikan platform ini kepada siapa saja yang ingin meningkatkan keahliannya.",
      author: "David",
      role: "Siswa kls 6",
      avatar: "https://i.pravatar.cc/150?img=13"
    }
  ];

  const nextTestimonial = () => {
    setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
  };

  const prevTestimonial = () => {
    setCurrentTestimonial((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  return (
    <section className="w-full pb-32 pt-16 flex flex-col items-center justify-center bg-[#F3F6F9] text-slate-800">
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 flex flex-col items-center">
        <div className="inline-block px-4 py-1.5 rounded-full border border-[#FCA341]/30 text-[#FCA341] text-xs font-bold uppercase tracking-widest mb-8 bg-white/50">
          Testimonials
        </div>
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-center leading-tight mb-4 tracking-tight text-slate-800">
          Disukai oleh para kreator <br /> dan tim di seluruh dunia.
        </h2>
        <p className="text-slate-500 text-center max-w-2xl mb-16 text-lg">
          Umpan balik nyata dari para pengguna yang menggunakan platform kami untuk tetap produktif dan fokus setiap harinya.
        </p>

        <div className="w-full flex items-center justify-center space-x-2 md:space-x-8">
          <button type="button" aria-label="Sebelumnya" 
            onClick={prevTestimonial} 
            className="w-10 h-10 md:w-12 md:h-12 flex-shrink-0 rounded-full bg-white hover:bg-[#7B61FF] hover:text-white hover:border-[#7B61FF] flex items-center justify-center transition-colors border border-slate-200 text-slate-400 shadow-sm"
          >
            <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
          </button>

          <div className="relative w-full max-w-3xl">
            <div className="absolute top-3 left-3 right-3 bottom-0 bg-[#7B61FF]/10 rounded-3xl -z-10" />
            <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-slate-100 relative z-10 text-slate-800 transition-all duration-500 ease-in-out">
              <p className="text-lg md:text-2xl font-medium leading-relaxed mb-10 text-slate-700">
                “{testimonials[currentTestimonial].text}”
              </p>
              <div className="flex items-center space-x-4">
                <img src={testimonials[currentTestimonial].avatar} alt={testimonials[currentTestimonial].author} className="w-12 h-12 rounded-full border-2 border-[#FCA341] p-0.5 shadow-sm" />
                <div>
                  <h4 className="font-bold text-sm md:text-base text-slate-800">{testimonials[currentTestimonial].author}</h4>
                  <p className="text-xs md:text-sm text-[#7B61FF] font-medium">{testimonials[currentTestimonial].role}</p>
                </div>
              </div>
            </div>
          </div>

          <button type="button" aria-label="Berikutnya" 
            onClick={nextTestimonial} 
            className="w-10 h-10 md:w-12 md:h-12 flex-shrink-0 rounded-full bg-white hover:bg-[#7B61FF] hover:text-white hover:border-[#7B61FF] flex items-center justify-center transition-colors border border-slate-200 text-slate-400 shadow-sm"
          >
            <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
          </button>
        </div>

        <div className="mt-24 flex flex-col items-center space-y-6">
          <p className="text-slate-500 text-sm font-medium">
            Bergabunglah dengan 2,000+ pengguna lainnya hari ini.
          </p>
          <button type="button" onClick={onMulai} className="px-8 py-3.5 rounded-full bg-[#FCA341] hover:bg-[#e89133] text-white font-bold tracking-wide shadow-lg shadow-[#FCA341]/30 transition-all transform hover:-translate-y-1">
            MULAI SEKARANG
          </button>
        </div>
      </div>
    </section>
  );
}