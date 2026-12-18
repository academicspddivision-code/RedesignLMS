import React from 'react';
import heroBg from '../../assets/background.webp';

export default function HomePage() {
  return (
    <main className="relative z-10 px-4 sm:px-6 lg:px-12 flex flex-col-reverse md:flex-row items-center justify-between min-h-[calc(100vh-144px)] pb-20 max-w-7xl mx-auto gap-10 md:gap-0">
      {/* Left: Text Content */}
      <div className="w-full md:w-1/2 space-y-5 md:space-y-6 pr-0 md:pr-10 text-center md:text-left">
        <div className="inline-block px-4 py-1.5 rounded-full bg-amber-100 text-amber-600 font-bold text-sm">
          Learning Management System
        </div>
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-blue-600 leading-[1.1] tracking-tight">
          Ruang<br />Anagata
        </h1>
        <p className="text-base md:text-lg text-slate-600 leading-relaxed max-w-lg font-medium mx-auto md:mx-0">
          Dokumentasi berbagai keperluan pembelajaran!<br />
          Modul, Pembelajaran, dan berbagai fungsi untuk kebutuhan pembelajaran.
        </p>
        <div className="flex items-center justify-center md:justify-start pt-4">
          <a href="https://wa.me/6288222232698?text=hallo%20saya%20mau%20bertanya%20terkait%20codingmu" target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto px-10 py-3.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-xl shadow-orange-500/30 transition-all transform hover:-translate-y-1">
            Get in Touch
          </a>
        </div>
      </div>

      {/* Right: Hero Image & Floating Logos */}
      <div className="w-full md:w-1/2 h-full flex items-center justify-center relative mt-10 md:mt-0">
        <div className="absolute top-10 left-0 animate-pulse hidden md:block" style={{ animationDuration: '4s' }}>
          <div className="w-14 h-14 bg-white rounded-2xl shadow-xl flex items-center justify-center transform -rotate-12 border border-slate-100 p-2">
            <img src="https://upload.wikimedia.org/wikipedia/commons/6/61/HTML5_logo_and_wordmark.svg" alt="HTML" className="w-full h-full object-contain" />
          </div>
        </div>
        <div className="absolute top-1/3 -right-4 animate-pulse hidden md:block" style={{ animationDuration: '3s', animationDelay: '1s' }}>
          <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center transform rotate-12 border border-slate-100 p-2">
            <img src="https://upload.wikimedia.org/wikipedia/commons/d/d5/CSS3_logo_and_wordmark.svg" alt="CSS" className="w-full h-full object-contain" />
          </div>
        </div>
        <div className="absolute bottom-20 left-10 animate-bounce hidden md:block" style={{ animationDuration: '5s' }}>
          <div className="w-16 h-16 bg-white rounded-full shadow-xl flex items-center justify-center border border-slate-100 p-3">
            <img src="https://upload.wikimedia.org/wikipedia/commons/a/a7/React-icon.svg" alt="React" className="w-full h-full object-contain" />
          </div>
        </div>
        <div className="absolute bottom-1/4 -right-10 animate-pulse hidden md.block" style={{ animationDuration: '4.5s', animationDelay: '0.5s' }}>
          <div className="w-14 h-14 bg-gray-900 rounded-2xl shadow-xl flex items-center justify-center transform rotate-6 p-2">
            <img src="https://upload.wikimedia.org/wikipedia/commons/1/19/Unity_Technologies_logo.svg" alt="Unity" className="w-full h-full object-contain brightness-0 invert" />
          </div>
        </div>
        <div className="absolute top-0 right-1/4 animate-bounce hidden md:block" style={{ animationDuration: '6s', animationDelay: '2s' }}>
          <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center transform -rotate-6 border border-slate-100 p-2">
            <img src="https://placehold.co/200x200/f97316/ffffff?text=Scratch" alt="Scratch Placeholder" className="w-full h-full object-contain rounded-xl" />
          </div>
        </div>
        <div className="relative z-10 w-full max-w-lg aspect-square flex items-center justify-center">
          <div className="absolute inset-0 bg-white/40 rounded-full blur-2xl -z-10" />
          <img src={heroBg} alt="Hero" className="w-full h-full object-contain drop-shadow-2xl hover:scale-105 transition-transform duration-500" />
        </div>
      </div>
    </main>
  );
}
