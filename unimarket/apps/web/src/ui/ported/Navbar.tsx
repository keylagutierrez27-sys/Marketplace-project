// Ported from the supplied ZIP; no authentication state or transport lives here.
import type {ReactNode} from 'react';
import { Bell, ChevronDown, Plus } from 'lucide-react';
import type { ActiveView, User } from './types';
import { getInitials } from './format';
import { useState, useRef, useEffect } from 'react';

interface NavbarProps {
  activeView: ActiveView;
  user: User | null;
  unreadCount: number;
  onNavigate: (view: ActiveView) => void;
  onLogout: () => void;
  extraActions?:ReactNode;
}

export function Navbar({ activeView, user, unreadCount, onNavigate, onLogout,extraActions }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&menuRef.current){setMenuOpen(false);menuRef.current.querySelector('button')?.focus();}};
    document.addEventListener('keydown',escape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {document.removeEventListener('mousedown', handleClickOutside);document.removeEventListener('keydown',escape);};
  }, []);

  const navItems: Array<{ id: ActiveView; label: string }> = [
    { id: 'inicio', label: 'Inicio' },
    { id: 'productos', label: 'Productos' },
    { id: 'servicios', label: 'Servicios' },
    { id: 'tutorias', label: 'Tutorías' },
  ];

  const isNavActive = (id: ActiveView) => {
    if (activeView === id) return true;
    if (
      id === 'inicio' &&
      ['perfil', 'publicaciones', 'solicitudes', 'acuerdos', 'pagos', 'notificaciones', 'registrar-pago'].includes(
        activeView
      )
    ) {
      return true;
    }
    return false;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#6B1222] text-white border-b border-[#520C19]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 min-h-16 py-3 flex flex-wrap items-center justify-between gap-3 xl:grid xl:grid-cols-[1fr_auto_1fr]">
        {/* Zona 1: Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('inicio')}
          className="font-display text-2xl font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E3B03B] rounded"
        >
          <span className="text-white">Uni</span>
          <span className="text-[#E3B03B]">Market</span>
        </button>

        {/* Zona 2: Enlaces de navegación */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Principal">
          {navItems.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-white/80 hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#E3B03B] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zona 3: Acción primaria + Sesión */}
        <div className="flex flex-wrap items-center justify-end gap-2 min-w-0 max-w-full">{extraActions}
          {user ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('notificaciones')}
                aria-label="Notificaciones"
                className="relative p-2 rounded-lg text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E3B03B] text-[#2D161A] text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  aria-label="Abrir menú de cuenta" aria-expanded={menuOpen} onKeyDown={e=>{if(e.key==='Escape')setMenuOpen(false);}} onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span className="w-8 h-8 rounded-full bg-[#E3B03B] text-[#2D161A] text-xs font-bold flex items-center justify-center">
                    {getInitials(`${user.first_name} ${user.last_name}`)}
                  </span>
                  <span className="hidden sm:inline text-sm font-medium max-w-[130px] truncate">
                    {user.first_name}
                  </span>
                  <ChevronDown className="w-4 h-4 text-white/80" />
                </button>

                {menuOpen && (
                  <div role="group" aria-label="Menú de cuenta" className="absolute right-0 mt-2 w-56 rounded-xl bg-white text-[#2D161A] shadow-xl border border-[#E8DFD3] py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#F2ECE3]">
                      <p className="text-sm font-semibold truncate">
                        {user.first_name} {user.last_name}
                      </p>
                      <p className="text-xs text-[#6E5659] truncate">{user.school}</p>
                    </div>
                    {[
                      { view: 'perfil' as ActiveView, label: 'Mi perfil' },
                      { view: 'publicaciones' as ActiveView, label: 'Mis publicaciones' },
                      { view: 'solicitudes' as ActiveView, label: 'Mis solicitudes' },
                      { view: 'acuerdos' as ActiveView, label: 'Mis acuerdos' },
                      { view: 'pagos' as ActiveView, label: 'Configuración de pagos' },
                      { view: 'notificaciones' as ActiveView, label: 'Notificaciones' },
                    ].map((entry) => (
                      <button
                        key={entry.view}
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate(entry.view);
                        }}
                        className="w-full text-left px-4 py-2 text-sm hover:bg-[#F9F6F1] transition-colors cursor-pointer"
                      >
                        {entry.label}
                      </button>
                    ))}
                    <div className="border-t border-[#F2ECE3] mt-1 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-[#B42318] hover:bg-[#FEF3F2] transition-colors cursor-pointer"
                      >
                        Cerrar sesión
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-3.5 py-2 text-sm font-medium text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Iniciar sesión
            </button>
          )}

          <button
            type="button"
            aria-label="Crear producto" onClick={() => onNavigate('publicar')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E3B03B] hover:bg-[#D29E26] text-[#2D161A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Publicar</span>
          </button>
        </div>
      </div>

      {/* Navegación móvil compacta */}
      <nav aria-label="Principal móvil" className="md:hidden flex items-center justify-around border-t border-white/10 px-2 py-1.5">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
              isNavActive(item.id) ? 'bg-white/15 text-[#E3B03B]' : 'text-white/80'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
