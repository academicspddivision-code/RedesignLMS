import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { fetchPublicFaqs } from '../lib/api';
import { sanitizeHtml, htmlToText } from '../lib/safeHtml';

const FALLBACK_FAQS = [
  { question: "Apakah pelatihan ini berbayar?", answer: "Pelatihan ini 100% gratis untuk peserta yang memenuhi syarat dan ketentuan yang berlaku." },
  { question: "Apakah peserta akan dinilai di tahap IN-2?", answer: "Ya, akan ada penilaian performa dan kehadiran pada tahap IN-2." },
  { question: "Apa yang dilakukan pada tahap IN-2?", answer: "Tahap IN-2 berfokus pada implementasi materi, diskusi kelompok, dan presentasi hasil proyek." },
  { question: "Apa yang harus dilakukan di tahap ON?", answer: "Peserta akan mempraktikkan langsung materi yang didapat ke dalam lingkungan kerja masing-masing." },
  { question: "Apa yang dimaksud dengan IN-1, ON, dan IN-2?", answer: "Ini adalah metode pelatihan terstruktur yang terdiri dari In-Service Learning 1, On-the-Job Learning, dan In-Service Learning 2." }
];

export default function FaqPage() {
  const scrollContainerRef = useRef(null);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [faqs, setFaqs] = useState(FALLBACK_FAQS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchPublicFaqs()
      .then((data) => {
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          // Answers are CKEditor HTML from the Laravel admin: sanitize once, render as markup.
          setFaqs(data.map((f) => ({
            ...f,
            question: htmlToText(f.question),
            category: f.category ? htmlToText(f.category) : f.category,
            answerHtml: sanitizeHtml(f.answer),
          })));
        }
      })
      .catch(() => {
        // Keep fallback FAQs if public API is unreachable.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const scrollToCard = (index) => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const cardWidth = 320 + 24;
      container.scrollTo({ left: index * cardWidth, behavior: 'smooth' });
    }
  };

  const scrollLeft = () => {
    const newIndex = Math.max(0, activeCardIndex - 1);
    setActiveCardIndex(newIndex);
    scrollToCard(newIndex);
  };

  const scrollRight = () => {
    const newIndex = Math.min(faqs.length - 1, activeCardIndex + 1);
    setActiveCardIndex(newIndex);
    scrollToCard(newIndex);
  };

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const scrollLeftPos = scrollContainerRef.current.scrollLeft;
      const cardWidth = 320 + 24;
      const index = Math.round(scrollLeftPos / cardWidth);
      if (index !== activeCardIndex && index >= 0 && index < faqs.length) {
        setActiveCardIndex(index);
      }
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-6 lg:px-12 pb-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 border-b border-slate-200 pb-8">
        <div>
          <h2 className="text-4xl md:text-5xl font-medium text-slate-800 leading-tight">
            Frequently <br />
            Asked <span className="text-orange-600 font-semibold">Questions</span>
          </h2>
        </div>
        <div className="mt-6 md:mt-0 max-w-xs flex flex-col items-start md:items-end text-left md:text-right">
          <p className="text-sm text-slate-500 mb-4 leading-relaxed">
            Find answers to common questions about our platform, project process, and technical expertise.
          </p>
          <div className="flex space-x-3">
            <button type="button" aria-label="Sebelumnya" onClick={scrollLeft} disabled={activeCardIndex === 0} className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${activeCardIndex === 0 ? 'border-slate-200 text-slate-300 cursor-not-allowed' : 'border-slate-300 hover:bg-slate-100 text-slate-600'}`}>
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button type="button" aria-label="Berikutnya" onClick={scrollRight} disabled={activeCardIndex >= faqs.length - 1} className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${activeCardIndex >= faqs.length - 1 ? 'bg-slate-300 text-white cursor-not-allowed' : 'bg-slate-900 hover:bg-slate-800 text-white'}`}>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div ref={scrollContainerRef} onScroll={handleScroll} className={`flex overflow-x-auto space-x-6 pb-8 snap-x snap-mandatory hide-scrollbar transition-opacity ${loading ? 'opacity-70' : 'opacity-100'}`} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        {faqs.map((faq, idx) => {
          const isHighlight = idx === activeCardIndex;
          return (
            <div key={idx} className={`min-w-[320px] max-w-[320px] h-[400px] flex flex-col p-8 rounded-3xl snap-center shrink-0 transition-all duration-500 shadow-sm ${isHighlight ? 'bg-[#1a386d] text-white scale-100' : 'bg-slate-100 text-slate-800 scale-95 opacity-80'}`}>
              {faq.category && (
                <span className={`text-[10px] font-bold uppercase tracking-wider mb-3 ${isHighlight ? 'text-orange-300' : 'text-slate-400'}`}>
                  {faq.category}
                </span>
              )}
              <h3 className="text-2xl font-medium mb-6">{faq.question}</h3>
              {faq.answerHtml != null ? (
                <div
                  className={`faq-answer text-sm leading-relaxed mt-auto min-h-0 overflow-y-auto pr-1 [&_p+p]:mt-2 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_ul]:my-2 [&_ol]:my-2 [&_li]:mt-1 [&_strong]:font-semibold [&_a]:underline ${isHighlight ? 'text-blue-100/80 [&_strong]:text-white' : 'text-slate-500 [&_strong]:text-slate-700'}`}
                  dangerouslySetInnerHTML={{ __html: faq.answerHtml }}
                />
              ) : (
                <p className={`text-sm leading-relaxed mt-auto ${isHighlight ? 'text-blue-100/80' : 'text-slate-500'}`}>{faq.answer}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
