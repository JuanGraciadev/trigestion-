import React from 'react';

export default function StatCard({ title, value, icon, color = 'sky', subtitle }) {
  const colorMap = {
    sky: {
      bg: 'bg-sky-50 text-sky-600 border-sky-100',
      gradient: 'from-sky-400 to-sky-600',
      shadow: 'hover:shadow-sky-100',
    },
    indigo: {
      bg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      gradient: 'from-indigo-500 to-purple-600',
      shadow: 'hover:shadow-indigo-100',
    },
    emerald: {
      bg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      gradient: 'from-emerald-400 to-emerald-600',
      shadow: 'hover:shadow-emerald-100',
    },
    amber: {
      bg: 'bg-amber-50 text-amber-600 border-amber-100',
      gradient: 'from-amber-400 to-amber-600',
      shadow: 'hover:shadow-amber-100',
    },
    rose: {
      bg: 'bg-rose-50 text-rose-600 border-rose-100',
      gradient: 'from-rose-400 to-rose-600',
      shadow: 'hover:shadow-rose-100',
    },
  };

  const current = colorMap[color] || colorMap.sky;

  return (
    <div
      className={`glass-card rounded-2xl sm:rounded-[2rem] p-6 border border-white/80 premium-shadow ${current.shadow} transition-all duration-300 transform hover:-translate-y-1`}
    >
      <div className="flex items-center justify-between mb-4">
        <div
          className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${current.gradient} flex items-center justify-center text-white text-xl shadow-md`}
        >
          <i className={`fas ${icon}`}></i>
        </div>
        {subtitle && (
          <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
            {subtitle}
          </span>
        )}
      </div>
      <div>
        <div className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight font-outfit mb-1">
          {value}
        </div>
        <div className="text-xs sm:text-sm font-semibold text-slate-500">
          {title}
        </div>
      </div>
    </div>
  );
}
