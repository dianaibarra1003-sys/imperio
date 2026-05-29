import React from 'react'
import logo from '../assets/grupo-imperio-logo.png';

const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-[var(--gi-border)] bg-gradient-to-r from-white via-[var(--gi-bg)] to-white">
      <div className="max-w-7xl mx-auto px-4 py-8 md:py-10 flex flex-col md:flex-row gap-6 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-[var(--gi-border)] bg-[var(--gi-bg)] hover:bg-white transition-colors duration-200 p-2.5">
            <img src={logo} alt="Grupo Imperio" className="h-10 w-10 object-contain" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--gi-navy)]">Grupo Imperio</div>
            <div className="text-xs text-[var(--gi-muted)]">Servicios Empresariales de Vigilancia</div>
          </div>
        </div>

        <div className="text-center md:text-right text-xs text-[var(--gi-muted)]">
          <div className="font-medium">Copyright 2026 Grupo Empresarial Imperio. Todos los derechos reservados.</div>
          <div className="mt-2 flex gap-4 justify-center md:justify-end text-[var(--gi-muted)] text-[11px]">
            <span>Sistema de Turnos</span>
            <span className="text-[var(--gi-border)]">·</span>
            <span>v1.0.0</span>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
