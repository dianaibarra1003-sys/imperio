import React from 'react';

export type SeccionApp =
  | 'cuadrante'
  | 'nomina'
  | 'novedades'
  | 'relevos'
  | 'cobertura'
  | 'personal'
  | 'puestos';

type Props = {
  activa: SeccionApp;
  onChange: (s: SeccionApp) => void;
  rol?: string;
};

const tabs: { id: SeccionApp; label: string; roles?: string[] }[] = [
  { id: 'cuadrante', label: 'Cuadrante' },
  { id: 'nomina', label: 'Nómina' },
  { id: 'novedades', label: 'Novedades' },
  { id: 'relevos', label: 'Relevos / Auditoría', roles: ['Admin', 'Supervisor'] },
  { id: 'cobertura', label: 'Cobertura 24/7', roles: ['Admin', 'Supervisor'] },
  { id: 'puestos', label: 'Puestos', roles: ['Admin'] },
  { id: 'personal', label: 'Personal', roles: ['Admin'] }
];

export const AppNav: React.FC<Props> = ({ activa, onChange, rol }) => {
  const visibles = tabs.filter((t) => !t.roles || (rol && t.roles.includes(rol)));

  return (
    <nav className="flex flex-wrap gap-2 mb-6" aria-label="Secciones principales">
      {visibles.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition border ${
            activa === t.id
              ? 'bg-imperio-azul text-white border-imperio-azul shadow-md shadow-imperio-azul/25'
              : 'bg-white text-imperio-azul-oscuro border-black/10 hover:border-imperio-azul/30'
          }`}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
};
