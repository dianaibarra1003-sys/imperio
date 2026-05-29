import nodemailer from 'nodemailer';
import { Empleado } from '../models';

/**
 * Notificaciones operativas con estrategia 100% gratuita:
 * - Email SMTP (Gmail/AppPassword, Mailtrap free, Mailpit local, etc.)
 * - WhatsApp CallMeBot (no oficial, gratis, opcional) - Envía a TODOS los empleados
 */
export class NotificacionesService {
  static async notificarPublicacionCuadrante(anio: number, mes: number, turnos: number) {
    const mensaje = `📋 Cuadrante ${mes}/${anio} publicado en Grupo Imperio. ${turnos} turnos confirmados.`;
    await this.enviar(mensaje, 'cuadrante_publicado');
    
    // Enviar a todos los empleados en background (no esperar)
    this.enviarWhatsappATodos(mensaje).catch(err => 
      console.error('Error enviando WhatsApp a todos:', err)
    );
  }

  static async notificarRelevo(
    puesto: string,
    fecha: string,
    original: string,
    reemplazo: string,
    motivo: string
  ) {
    const mensaje = `🔄 Relevo en ${puesto} (${fecha}): ${original} → ${reemplazo}. Motivo: ${motivo}`;
    await this.enviar(mensaje, 'relevo');
    
    // Enviar a todos en background
    this.enviarWhatsappATodos(mensaje).catch(err =>
      console.error('Error enviando WhatsApp a todos:', err)
    );
  }

  private static async enviar(mensaje: string, tipo: string) {
    console.log(`[NOTIFICACIÓN:${tipo}] ${mensaje}`);

    const resultados: string[] = [];
    if (await this.enviarEmailGratis(mensaje, tipo)) resultados.push('email');

    return { ok: true, canal: resultados.length ? resultados.join('+') : 'log' };
  }

  /**
   * Envía WhatsApp a TODOS los empleados activos con celular registrado
   * Lo hace lentamente (1 msg/seg) para no sobrecargar CallMeBot
   */
  private static async enviarWhatsappATodos(mensaje: string): Promise<void> {
    const apiKey = process.env.CALLMEBOT_APIKEY;
    if (!apiKey) {
      console.log('  ℹ️ CALLMEBOT_APIKEY no configurada. WhatsApp a todos desactivado.');
      return;
    }

    try {
      const empleados = await Empleado.findAll({
        where: { estado: 'Activo' },
        attributes: ['id', 'nombre', 'celular']
      });

      const conCelular = empleados.filter((e) => e.celular?.trim());
      if (!conCelular.length) {
        console.log('  ℹ️ No hay empleados con celular registrado.');
        return;
      }

      console.log(`  📤 Iniciando envío de WhatsApp a ${conCelular.length} empleados...`);

      // Enviar con delay de 1 segundo entre cada uno para no sobrecargar
      for (let i = 0; i < conCelular.length; i++) {
        const emp = conCelular[i];
        if (!emp.celular) continue;

        try {
          await this.enviarWhatsappIndividual(emp.celular, mensaje, apiKey);
          console.log(`  ✓ [${i + 1}/${conCelular.length}] WhatsApp enviado a ${emp.nombre}`);
          
          // Delay de 1 segundo entre mensajes
          if (i < conCelular.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        } catch (err) {
          console.error(`  ✗ Error enviando a ${emp.nombre} (${emp.celular}):`, err);
        }
      }

      console.log(`  ✅ Completado envío de WhatsApp a ${conCelular.length} empleados`);
    } catch (error) {
      console.error('  ✗ Error al obtener empleados para WhatsApp:', error);
    }
  }

  /**
   * Envía un WhatsApp individual a un número
   */
  private static async enviarWhatsappIndividual(
    phone: string,
    mensaje: string,
    apiKey: string
  ): Promise<boolean> {
    try {
      const url = new URL('https://api.callmebot.com/whatsapp.php');
      url.searchParams.set('phone', phone);
      url.searchParams.set('apikey', apiKey);
      url.searchParams.set('text', mensaje);

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return true;
    } catch (error) {
      throw error;
    }
  }

  private static async enviarEmailGratis(mensaje: string, tipo: string): Promise<boolean> {
    const to = process.env.NOTIFY_EMAIL;
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || user;
    if (!to || !host || !user || !pass || !from) return false;

    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass }
      });
      await transporter.sendMail({
        from,
        to,
        subject: `[Grupo Imperio] ${tipo}`,
        text: mensaje
      });
      console.log(`  → Email enviado a ${to}`);
      return true;
    } catch (error) {
      console.error('  → Error enviando email:', error);
      return false;
    }
  }
}
