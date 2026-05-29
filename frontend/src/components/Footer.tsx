import React from 'react'
import logo from '../assets/grupo-imperio-logo.png';

const Footer: React.FC = () => {
  return (
    <footer className="mt-10 border-t border-black/5 bg-white">
      <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col md:flex-row gap-6 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-black/5 bg-imperio-gris p-2">
            <img src={logo} alt="Grupo Imperio" className="h-10 w-10 object-contain" />
          </div>
          <div>
            <div className="text-sm font-semibold text-imperio-azul-oscuro">Grupo Imperio</div>
            <div className="text-xs text-black/60">Servicios Empresariales de Vigilancia</div>
          </div>
        </div>

        <div className="text-center md:text-right text-xs text-black/60">
          <div>© 2026 Grupo Empresarial Imperio. Todos los derechos reservados.</div>
          <div className="mt-1">Sistema de Turnos · v1.0.0</div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
