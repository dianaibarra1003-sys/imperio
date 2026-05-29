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
    <header className="imperio-header bg-gradient-to-r from-imperio-azul-oscuro to-imperio-azul">
      <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-4 min-w-0">
          <div className="bg-white/10 border border-white/10 rounded-2xl p-2">
            <img
              src={logo}
              alt="Grupo Imperio"
              className="h-10 w-10 object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-bold leading-tight truncate">
              GRUPO IMPERIO
            </h1>
            <p className="text-xs md:text-sm text-white/80 truncate">
              Servicios Empresariales de Vigilancia · Turnos y Cuadrante
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 relative">
          {usuario && (
            <>
              <div className="text-right">
                <p className="text-sm font-semibold">{usuario.email}</p>
                <p className="text-xs text-white/70">{usuario.rol_acceso}</p>
              </div>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="h-10 w-10 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 transition grid place-items-center"
                aria-label="Abrir menú"
              >
                <span className="text-lg leading-none">⋮</span>
              </button>

              {menuOpen && (
                <div className="absolute top-12 right-0 bg-white text-imperio-texto rounded-2xl shadow-xl p-2 min-w-48 border border-black/5">
                  <div className="px-3 py-2">
                    <div className="text-xs text-black/60">Sesión</div>
                    <div className="text-sm font-semibold text-imperio-azul-oscuro">
                      {usuario.email}
                    </div>
                  </div>
                  <div className="h-px bg-black/5 my-1" />
                  <div className="p-2">
                    <Button
                      onClick={onLogout}
                      variant="secondary"
                      className="w-full justify-center"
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
