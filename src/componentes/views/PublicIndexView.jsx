import React, { useEffect, useRef, useState } from 'react';

export default function PublicIndexView({ onOpenLogin, onOpenRegister }) {
  const [navScrolled, setNavScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const revealRefs = useRef([]);

  /* ── Navbar scroll effect ── */
  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* ── Reveal on scroll ── */
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('reveal-active'); observer.unobserve(e.target); } }),
      { threshold: 0.15 }
    );
    revealRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const reveal = (delay = 0) => ({
    ref: (el) => { if (el && !revealRefs.current.includes(el)) revealRefs.current.push(el); },
    className: 'reveal-el',
    style: { transitionDelay: `${delay}ms` },
  });

  return (
    <>
      {/* ── Estilos inline equivalentes al PHP ── */}
      <style>{`
        .reveal-el {
          opacity: 0;
          transform: translateY(40px);
          transition: opacity 1s cubic-bezier(0.16,1,0.3,1), transform 1s cubic-bezier(0.16,1,0.3,1);
        }
        .reveal-active {
          opacity: 1 !important;
          transform: translateY(0) !important;
        }
        @keyframes floating {
          0%   { transform: translateY(0px); }
          50%  { transform: translateY(-12px); }
          100% { transform: translateY(0px); }
        }
        .animate-float { animation: floating 5s ease-in-out infinite; }

        @keyframes blob {
          0%   { transform: translate(0px,0px) scale(1); }
          33%  { transform: translate(30px,-50px) scale(1.1); }
          66%  { transform: translate(-20px,20px) scale(0.9); }
          100% { transform: translate(0px,0px) scale(1); }
        }
        .animate-blob { animation: blob 8s infinite alternate; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }

        .water-glass {
          background: rgba(255,255,255,0.75);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255,255,255,0.8);
          box-shadow: 0 10px 40px -10px rgba(14,165,233,0.15);
        }
        .text-water-gradient {
          background: linear-gradient(to right, #0ea5e9, #0284c7);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .bg-water-gradient { background: linear-gradient(135deg,#0ea5e9 0%,#3b82f6 100%); }

        .btn-shine { position:relative; overflow:hidden; }
        .btn-shine::after {
          content:''; position:absolute; top:-50%; left:-50%;
          width:200%; height:200%;
          background: linear-gradient(to right,rgba(255,255,255,0) 0%,rgba(255,255,255,0.4) 50%,rgba(255,255,255,0) 100%);
          transform: rotate(30deg) translateY(-100%);
          transition: all 0.6s ease;
        }
        .btn-shine:hover::after { transform: rotate(30deg) translateY(100%); }

        .glass-card-index {
          background: rgba(255,255,255,0.7);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.4);
          box-shadow: 0 20px 40px -15px rgba(0,0,0,0.05);
        }
        .premium-shadow-index { box-shadow: 0 20px 40px -15px rgba(0,0,0,0.05); }
      `}</style>

      <div className="relative overflow-x-hidden" style={{ fontFamily: "'Outfit', sans-serif", backgroundColor: '#f0f9ff', color: '#0f172a' }}>

        {/* ══ NAVBAR ══ */}
        <nav
          className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${navScrolled ? 'py-1 shadow-sm' : 'py-3'}`}
          style={navScrolled ? { background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.6)' } : {}}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <img src="/triges.png" alt="Trigestion Logo" className="h-10 w-auto drop-shadow-md" />
              <span className="text-2xl sm:text-3xl font-black text-sky-800 tracking-tight">TRIGESTION</span>
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden w-11 h-11 rounded-xl bg-white/80 backdrop-blur border border-sky-100 text-sky-700 flex items-center justify-center shadow-sm hover:bg-sky-50 transition-all"
              onClick={() => setMobileMenuOpen((p) => !p)}
            >
              <i className={`fas ${mobileMenuOpen ? 'fa-times' : 'fa-bars'} text-lg`}></i>
            </button>

            {/* Desktop links */}
            <div className="hidden md:flex items-center gap-8 font-bold text-slate-600">
              <a href="#beneficios" className="hover:text-sky-600 transition-colors">Beneficios</a>
              <a href="#productos"  className="hover:text-sky-600 transition-colors">Productos</a>
              <button onClick={onOpenLogin}    className="text-sky-800 hover:text-sky-600 transition-colors">Iniciar Sesión</button>
              <button
                onClick={onOpenRegister}
                className="btn-shine px-8 py-3.5 rounded-full bg-water-gradient shadow-[0_10px_20px_-5px_rgba(14,165,233,0.5)] hover:shadow-[0_15px_30px_-5px_rgba(14,165,233,0.6)] transition-all text-white font-bold transform hover:-translate-y-1 tracking-wide"
              >
                Registrarse <i className="fas fa-user-plus ml-1"></i>
              </button>
            </div>
          </div>

          {/* Mobile menu */}
          {mobileMenuOpen && (
            <div className="md:hidden absolute top-full left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-sky-100 shadow-[0_15px_30px_-10px_rgba(0,0,0,0.1)]">
              <div className="flex flex-col gap-2 p-4 max-w-7xl mx-auto">
                <a href="#beneficios" onClick={() => setMobileMenuOpen(false)} className="px-5 py-3.5 rounded-xl text-slate-700 font-bold hover:bg-sky-50 hover:text-sky-600 transition-all flex items-center gap-3">
                  <i className="fas fa-shield-halved text-sky-400 w-5"></i> Beneficios
                </a>
                <a href="#productos" onClick={() => setMobileMenuOpen(false)} className="px-5 py-3.5 rounded-xl text-slate-700 font-bold hover:bg-sky-50 hover:text-sky-600 transition-all flex items-center gap-3">
                  <i className="fas fa-bottle-water text-sky-400 w-5"></i> Productos
                </a>
                <div className="border-t border-slate-100 my-2"></div>
                <button onClick={() => { setMobileMenuOpen(false); onOpenLogin(); }} className="px-5 py-3.5 rounded-xl text-slate-700 font-bold hover:bg-slate-50 transition-all flex items-center gap-3">
                  <i className="fas fa-right-to-bracket text-sky-400 w-5"></i> Iniciar Sesión
                </button>
                <button onClick={() => { setMobileMenuOpen(false); onOpenRegister(); }} className="px-5 py-3.5 rounded-xl bg-water-gradient text-white font-bold text-center shadow-md">
                  <i className="fas fa-user-plus mr-2"></i> Registrarse
                </button>
              </div>
            </div>
          )}
        </nav>

        {/* ══ HERO ══ */}
        <section className="relative min-h-[90vh] flex items-center pt-20 overflow-hidden">
          {/* Background */}
          <div className="absolute inset-0 z-0">
            <img src="/login_bg.png" alt="Agua Pura" className="w-full h-full object-cover object-center brightness-110 opacity-80" />
            <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(240,249,255,0.7), rgba(255,255,255,0.4), white)' }}></div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 w-full grid lg:grid-cols-2 gap-8 sm:gap-12 items-center">
            {/* Left text */}
            <div className="text-center lg:text-left mt-10 lg:mt-0" {...reveal()}>
              <div className="absolute -top-10 -left-10 w-64 h-64 bg-sky-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob -z-10"></div>
              <div className="absolute top-20 left-40 w-72 h-72 bg-indigo-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-2000 -z-10"></div>

              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/80 backdrop-blur-md border border-white mb-6 shadow-[0_5px_15px_rgba(14,165,233,0.15)] hover:scale-105 transition-transform cursor-default">
                <i className="fas fa-droplet text-sky-500"></i>
                <span className="text-sm font-black text-sky-700 uppercase tracking-widest">Frescura y Pureza</span>
              </div>

              <h1 className="text-3xl sm:text-5xl md:text-7xl font-black text-slate-800 leading-[1.1] mb-6 tracking-tight drop-shadow-sm">
                La mejor <span className="text-water-gradient">hidratación</span> para tu familia.
              </h1>

              <p className="text-lg md:text-xl text-slate-600 mb-10 font-medium max-w-lg mx-auto lg:mx-0 leading-relaxed drop-shadow-sm">
                Agua purificada de máxima calidad, directo a tu puerta. Realiza tu pedido en segundos con la plataforma Trigestion.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <button
                  onClick={onOpenRegister}
                  className="btn-shine w-full sm:w-auto px-9 py-4 rounded-2xl bg-water-gradient text-white font-bold hover:shadow-[0_15px_40px_-10px_rgba(14,165,233,0.6)] transform hover:-translate-y-1 transition-all text-lg flex items-center justify-center gap-3"
                >
                  <i className="fas fa-shopping-basket"></i> Haz tu pedido
                </button>
                <a
                  href="#beneficios"
                  className="w-full sm:w-auto px-9 py-4 rounded-2xl bg-white/80 backdrop-blur-sm border-2 border-sky-100 text-sky-700 font-bold hover:bg-sky-50 hover:border-sky-300 transition-all text-lg flex items-center justify-center gap-3 shadow-sm transform hover:-translate-y-1"
                >
                  Conoce más <i className="fas fa-arrow-down"></i>
                </a>
              </div>
            </div>

            {/* Right card */}
            <div className="hidden lg:flex justify-center items-center relative animate-float" {...reveal(200)}>
              <div className="relative w-[420px] h-[520px] water-glass rounded-[3.5rem] p-10 flex flex-col items-center justify-center text-center hover:rotate-2 transition-transform duration-500">
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-sky-200 rounded-full blur-3xl opacity-50"></div>
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-indigo-200 rounded-full blur-3xl opacity-50"></div>
                <img src="/triges.png" alt="Botella Trigestion" className="w-48 h-auto object-contain mb-8 filter drop-shadow-2xl" />
                <h3 className="text-3xl font-black text-slate-800 mb-2">Agua Premium</h3>
                <p className="text-sky-600 font-bold mb-6">100% Purificada</p>
                <div className="flex gap-2">
                  <span className="w-3 h-3 rounded-full bg-sky-300"></span>
                  <span className="w-3 h-3 rounded-full bg-sky-400"></span>
                  <span className="w-3 h-3 rounded-full bg-sky-500"></span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ══ BENEFICIOS ══ */}
        <section id="beneficios" className="py-28 px-6 relative bg-gradient-to-b from-white to-slate-50">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-20" {...reveal()}>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 mb-6 shadow-sm">
                <i className="fas fa-shield-halved text-emerald-500 text-sm"></i>
                <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Beneficios Exclusivos</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-black text-slate-800 mb-6">
                ¿Por qué elegir{' '}
                <span className="text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(to right,#0ea5e9,#6366f1)' }}>Trigestion</span>?
              </h2>
              <p className="text-slate-500 max-w-2xl mx-auto font-medium text-lg leading-relaxed">
                Nos preocupamos por tu salud y bienestar, por eso nuestro proceso garantiza la máxima calidad en cada gota.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 sm:gap-10">
              {[
                { icon: 'fa-tint',         bg: 'from-sky-100 to-blue-50',    text: 'text-sky-500',    shadow: 'rgba(14,165,233,0.15)',  title: '100% Pura',          desc: 'Sometida a rigurosos procesos de filtración y purificación para asegurar un sabor fresco e inigualable.' },
                { icon: 'fa-truck-fast',   bg: 'from-emerald-100 to-teal-50',text: 'text-emerald-500',shadow: 'rgba(16,185,129,0.15)', title: 'Entrega Inmediata',  desc: 'Olvídate de cargar pesados garrafones. Pídelo desde tu celular y nosotros lo llevamos hasta tu puerta.', delay: 150 },
                { icon: 'fa-mobile-screen',bg: 'from-indigo-100 to-purple-50',text:'text-indigo-500', shadow: 'rgba(99,102,241,0.15)',  title: 'Pedidos Fáciles',    desc: 'Una plataforma moderna e intuitiva donde puedes ver tus compras y realizar nuevos pedidos en segundos.', delay: 300 },
              ].map((b) => (
                <div
                  key={b.title}
                  className="water-glass p-12 rounded-[3rem] text-center group hover:-translate-y-4 transition-all duration-500"
                  style={{ '--hover-shadow': `0 20px 40px -10px ${b.shadow}` }}
                  {...reveal(b.delay || 0)}
                >
                  <div className={`w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br ${b.bg} ${b.text} flex items-center justify-center text-4xl mb-8 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-inner`}>
                    <i className={`fas ${b.icon} drop-shadow-md`}></i>
                  </div>
                  <h3 className="text-2xl font-black text-slate-800 mb-4">{b.title}</h3>
                  <p className="text-slate-500 font-medium leading-relaxed">{b.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ PRODUCTOS ══ */}
        <section id="productos" className="py-28 px-6 relative bg-white border-t border-slate-100 overflow-hidden">
          <div className="absolute top-40 left-10 w-20 h-20 bg-sky-100 rounded-full mix-blend-multiply opacity-50 animate-float"></div>
          <div className="absolute bottom-40 right-20 w-32 h-32 bg-indigo-50 rounded-full mix-blend-multiply opacity-50 animate-float animation-delay-2000"></div>

          <div className="max-w-7xl mx-auto relative z-10">
            <div className="text-center mb-20" {...reveal()}>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 border border-amber-100 mb-6 shadow-sm hover:rotate-3 transition-transform cursor-default">
                <i className="fas fa-star text-amber-500 animate-pulse"></i>
                <span className="text-[10px] font-black text-amber-700 uppercase tracking-widest">Catálogo Premium</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-black text-slate-800 mb-6 tracking-tight">
                Nuestros{' '}
                <span className="text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(to right,#38bdf8,#6366f1)' }}>Productos</span>
              </h2>
              <p className="text-slate-500 max-w-2xl mx-auto font-medium text-lg leading-relaxed">
                Conoce nuestra línea de hidratación. Agua pura, alcalina y mineralizada en presentaciones adaptadas a tu estilo de vida.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 sm:gap-10">
              {[
                { img: '/garrafon_premium.png',   badge: 'Agua Purificada', badgeColor: 'text-slate-500',   title: 'Garrafón Premium 20L',     desc: 'Agua 100% purificada ideal para el dispensador de tu hogar o negocio.',             price: '$12,000', btnBg: 'bg-sky-500 hover:bg-sky-600 shadow-sky-500/30',     hover: 'group-hover:text-sky-600' },
                { img: '/botella_individual.png', badge: 'Agua Premium',    badgeColor: 'text-slate-500',   title: 'Botella de Cristal 500ml',  desc: 'Diseño minimalista y elegante. La porción perfecta para acompañar tus comidas.',  price: '$3,500',  btnBg: 'bg-sky-500 hover:bg-sky-600 shadow-sky-500/30',     hover: 'group-hover:text-sky-600',   delay: 150 },
                { img: '/botella_deportiva.png',  badge: 'Agua Alcalina',   badgeColor: 'text-emerald-500', title: 'Termo Deportivo 750ml',     desc: 'Mantiene el frío por horas. Diseñado para el gimnasio o actividades al aire libre.', price: '$8,900', btnBg: 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30', hover: 'group-hover:text-emerald-600', delay: 300 },
              ].map((p) => (
                <div
                  key={p.title}
                  className="glass-card-index rounded-[3rem] p-8 border border-slate-100 premium-shadow-index hover:shadow-[0_30px_60px_-15px_rgba(14,165,233,0.2)] hover:-translate-y-3 transition-all duration-500 group flex flex-col relative overflow-hidden bg-white"
                  {...reveal(p.delay || 0)}
                >
                  <div className="absolute top-6 left-6 z-10 bg-white/90 backdrop-blur border border-slate-200 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm">
                    <span className={p.badgeColor}>{p.badge}</span>
                  </div>
                  <div className="w-full aspect-square bg-white rounded-[2rem] mb-6 flex items-center justify-center border border-slate-100 shadow-inner p-4 relative group-hover:bg-sky-50/50 transition-colors">
                    <div className="absolute inset-0 bg-sky-400/20 blur-2xl rounded-full scale-50 group-hover:scale-100 transition-transform duration-500 opacity-0 group-hover:opacity-100"></div>
                    <img src={p.img} alt={p.title} className="max-w-[80%] max-h-[80%] object-contain relative z-[5] group-hover:scale-105 transition-transform duration-500 filter drop-shadow-2xl" />
                  </div>
                  <div className="flex-1 flex flex-col">
                    <h3 className={`text-xl font-bold text-slate-800 mb-2 leading-tight transition-colors ${p.hover}`}>{p.title}</h3>
                    <p className="text-slate-500 text-sm font-medium mb-6">{p.desc}</p>
                    <div className="mt-auto pt-6 flex items-end justify-between border-t border-slate-200/60">
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Precio Unitario</span>
                        <span className="text-2xl font-black text-slate-800">{p.price}</span>
                      </div>
                      <button
                        onClick={onOpenRegister}
                        className={`w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-lg transform active:scale-95 transition-all ${p.btnBg}`}
                      >
                        <i className="fas fa-plus"></i>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mt-16" {...reveal()}>
              <button
                onClick={onOpenRegister}
                className="btn-shine inline-flex items-center gap-3 px-10 py-5 rounded-full bg-slate-900 text-white font-bold hover:scale-105 transition-all text-sm shadow-[0_15px_30px_-10px_rgba(15,23,42,0.5)] tracking-wide"
              >
                Explorar todo el catálogo <i className="fas fa-arrow-right"></i>
              </button>
            </div>
          </div>
        </section>

        {/* ══ CTA ══ */}
        <section className="py-28 px-6 relative">
          <div
            className="max-w-5xl mx-auto p-8 sm:p-14 md:p-24 rounded-[2rem] sm:rounded-[3.5rem] text-center relative overflow-hidden border-none reveal-el reveal-active"
            style={{ background: 'linear-gradient(to right,#0284c7,#4338ca)', boxShadow: '0 30px 60px -15px rgba(14,165,233,0.5)' }}
          >
            <div className="absolute inset-0 opacity-10 mix-blend-overlay bg-cover bg-center" style={{ backgroundImage: "url('/login_bg.png')" }}></div>
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>

            <div className="relative z-10">
              <div className="w-24 h-24 mx-auto rounded-3xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 mb-8 -rotate-3 hover:rotate-3 transition-transform duration-300">
                <i className="fas fa-bottle-water text-5xl text-white"></i>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-6 tracking-tight drop-shadow-md">Refresca tu vida hoy.</h2>
              <p className="text-sky-100 mb-10 font-medium text-lg md:text-xl max-w-2xl mx-auto opacity-90">
                Únete a nuestra plataforma premium y mantén tu hogar siempre hidratado con la mejor calidad del mercado.
              </p>
              <button
                onClick={onOpenRegister}
                className="btn-shine inline-flex items-center gap-2 px-10 py-5 rounded-full bg-white text-sky-700 font-black hover:-translate-y-1 hover:shadow-xl transition-all text-lg tracking-wide"
              >
                <i className="fas fa-user-plus mr-1"></i> Crear cuenta de cliente
              </button>
              <p className="mt-8 text-sky-100 text-sm font-medium">
                ¿Ya tienes cuenta?{' '}
                <button onClick={onOpenLogin} className="text-white hover:text-sky-200 transition-colors underline decoration-2 underline-offset-4 font-bold">
                  Inicia sesión
                </button>
              </p>
            </div>
          </div>
        </section>

        {/* ══ FOOTER ══ */}
        <footer className="py-10 px-6 text-slate-400 text-center relative z-10" style={{ background: '#0f172a' }}>
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-center gap-3 mb-6">
              <img src="/triges.png" alt="Trigestion Logo" className="h-8 w-auto opacity-40" style={{ filter: 'brightness(0) invert(1)' }} />
              <span className="text-2xl font-black tracking-tight text-slate-500">TRIGESTION</span>
            </div>
            <p className="text-sm font-medium uppercase tracking-widest">
              &copy; {new Date().getFullYear()} Trigestion. Todos los derechos reservados.
            </p>
          </div>
        </footer>

      </div>
    </>
  );
}
