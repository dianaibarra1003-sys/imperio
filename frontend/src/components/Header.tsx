import React, { useState } from 'react';
import logo from '../assets/grupo-imperio-logo.png';
import { Button } from './ui/Button';

interface HeaderProps {
  onLogout: () => void;
  usuario: {
    nombre?: string;
    email?: string;
    rol_acceso?: string;
  } | null;
}

const Header: React.FC<HeaderProps> = ({ onLogout, usuario }) => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-[var(--gi-navy)] via-[var(--gi-blue)] to-[#2c3a7a] backdrop-blur-sm border-b border-white/10 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-3 md:py-4 flex justify-between items-center">
        <div className="flex items-center gap-3 md:gap-4 min-w-0">
          <div className="bg-white/15 hover:bg-white/20 border border-white/20 rounded-2xl p-2.5 transition-all duration-200 backdrop-blur-xs">
            <img
              src={logo}
              alt="Grupo Imperio"
              className="h-10 w-10 object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg md:text-2xl font-bold leading-tight text-white truncate tracking-tight">
              GRUPO IMPERIO
            </h1>
            <p className="text-xs md:text-sm text-white/75 truncate leading-tight">
              Vigilancia Empresarial · Sistema de Turnos
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-4 relative">
          {usuario && (
            <>
              <div className="hidden sm:block text-right">
                <p className="text-sm font-semibold text-white">{usuario.email}</p>
                <p className="text-xs text-white/70">{usuario.rol_acceso}</p>
              </div>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="h-11 w-11 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 transition-all duration-200 grid place-items-center group"
                aria-label="Abrir menú de usuario"
              >
                <span className="text-lg leading-none group-hover:scale-110 transition-transform duration-200">⋮</span>
              </button>

              {menuOpen && (
                <div className="absolute top-14 right-0 bg-white text-[var(--gi-text)] rounded-2xl shadow-lg p-1 min-w-56 border border-[var(--gi-border)] backdrop-blur-xl z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="px-4 py-3 border-b border-[var(--gi-border)]">
                    <div className="text-xs text-[var(--gi-muted)] font-medium uppercase tracking-wide">Sesión actual</div>
                    <div className="text-sm font-semibold text-[var(--gi-navy)] mt-1 truncate">{usuario.email}</div>
                    <div className="text-xs text-[var(--gi-muted)] mt-0.5">{usuario.rol_acceso}</div>
                  </div>
                  <div className="p-2">
                    <Button
                      onClick={onLogout}
                      variant="secondary"
                      className="w-full justify-center text-sm"
                    >
                      Cerrar sesión
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
