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
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-imperio-gris">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-imperio-azul/15 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-imperio-amarillo/20 blur-3xl" />
      </div>

      <div className="w-full max-w-md relative">
        <Card className="overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-imperio-azul-oscuro to-imperio-azul text-white">
            <div className="flex items-center gap-4">
              <div className="bg-white/10 border border-white/10 rounded-2xl p-2">
                <img src={logo} alt="Grupo Imperio" className="h-12 w-12 object-contain" />
              </div>
              <div>
                <h1 className="text-xl font-bold leading-tight">GRUPO IMPERIO</h1>
                <p className="text-sm text-white/80">Gestión de turnos y cuadrante</p>
              </div>
            </div>
          </CardHeader>

          <CardBody>
            <form onSubmit={handleLogin} className="space-y-4">
              {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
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

              <Button type="submit" disabled={cargando} className="w-full">
                {cargando ? 'Ingresando…' : 'Ingresar'}
              </Button>

              <div className="text-xs text-black/60">
                Al ingresar aceptas el uso interno del sistema para la gestión de turnos.
              </div>
            </form>
          </CardBody>

          <div className="bg-black/[0.02] px-6 py-4 text-center text-xs text-black/60">
            Servicios Empresariales de Vigilancia · © 2026 Grupo Empresarial Imperio
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Login;
