import React, { useState } from 'react';
import api from '../utils/api';
import logo from '../assets/grupo-imperio-logo.png';
import { Button } from './ui/Button';
import { Card, CardBody, CardHeader } from './ui/Card';
import { Input } from './ui/Input';

interface LoginProps {
  onLoginSuccess: (token: string, usuario: any) => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError(null);

    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', data.token);
      onLoginSuccess(data.token, data.usuario);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error en login');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-[var(--gi-bg)]">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-[var(--gi-blue)]/15 blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[var(--gi-gold)]/20 blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div className="w-full max-w-md relative z-10">
        <Card className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
          <CardHeader className="bg-gradient-to-br from-[var(--gi-navy)] via-[var(--gi-blue)] to-[#2c3a7a] text-white">
            <div className="flex items-center gap-4">
              <div className="bg-white/15 hover:bg-white/25 border border-white/20 rounded-2xl p-2.5 transition-all duration-200 backdrop-blur-xs">
                <img src={logo} alt="Grupo Imperio" className="h-12 w-12 object-contain" />
              </div>
              <div>
                <h1 className="text-2xl font-bold leading-tight tracking-tight">GRUPO IMPERIO</h1>
                <p className="text-sm text-white/80">Sistema de Gestión de Turnos</p>
              </div>
            </div>
          </CardHeader>

          <CardBody>
            <form onSubmit={handleLogin} className="space-y-5">
              {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 font-medium animate-in slide-in-from-top-2 duration-300">
                  {error}
                </div>
              ) : null}

              <Input
                label="Correo electrónico"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                autoComplete="email"
                required
              />

              <Input
                label="Contraseña"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />

              <Button type="submit" disabled={cargando} className="w-full font-medium">
                {cargando ? 'Ingresando…' : 'Ingresar'}
              </Button>

              <div className="text-xs text-[var(--gi-muted)] text-center leading-relaxed">
                Al ingresar aceptas el uso interno del sistema para la gestión de turnos de Grupo Imperio.
              </div>
            </form>
          </CardBody>

          <div className="bg-gradient-to-r from-[var(--gi-navy)]/5 to-[var(--gi-blue)]/5 px-6 py-4 text-center text-xs text-[var(--gi-muted)] border-t border-[var(--gi-border)]">
            Servicios Empresariales de Vigilancia · Copyright 2026 Grupo Empresarial Imperio
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Login;
