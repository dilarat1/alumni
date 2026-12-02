const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

/**
 * MailtrapProvider (Provider Layer: Controller -> Service -> Provider)
 *
 * Isolates all Mailtrap.io SMTP & Nodemailer transport details from the rest of
 * the application. Switching to another provider (e.g., SendGrid, Resend, SES)
 * only requires swapping this Provider while keeping MailService & Controllers intact.
 */
class MailtrapProvider {
  constructor() {
    this.name = 'Mailtrap.io SMTP';
  }

  /**
   * Reads fresh .env overrides (if present) merged with process.env so updating
   * Mailtrap credentials in .env takes effect without container rebuilds.
   */
  _readEnvConfig() {
    const envFromFile = {};
    const envPath = path.join(__dirname, '..', '..', '.env');
    try {
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line || line.startsWith('#')) continue;
          const eqIdx = line.indexOf('=');
          if (eqIdx === -1) continue;
          const key = line.slice(0, eqIdx).trim();
          let val = line.slice(eqIdx + 1).trim();
          if (
            (val.startsWith('"') && val.endsWith('"')) ||
            (val.startsWith("'") && val.endsWith("'"))
          ) {
            val = val.slice(1, -1);
          }
          envFromFile[key] = val;
        }
      }
    } catch (_) {
      // Fall back silently to process.env
    }

    const pick = (key, fallback) => {
      if (envFromFile[key] !== undefined && envFromFile[key] !== '') return envFromFile[key];
      if (process.env[key] !== undefined && process.env[key] !== '') return process.env[key];
      return fallback;
    };

    const host = pick('MAIL_HOST', 'sandbox.smtp.mailtrap.io');
    const port = parseInt(pick('MAIL_PORT', '2525'), 10) || 2525;
    const user = pick('MAIL_USER', '');
    const pass = pick('MAIL_PASS', '');
    const from = pick('MAIL_FROM', 'AlumniConnect <noreply@alumniconnect.edu.tr>');

    const isPlaceholder = v =>
      !v || v.startsWith('your_mailtrap_') || v === 'changeme';

    const configured = !isPlaceholder(user) && !isPlaceholder(pass);

    return { host, port, user, pass, from, configured };
  }

  /**
   * Returns current Mailtrap provider configuration status (safe for UI/API).
   */
  getConfigStatus() {
    const cfg = this._readEnvConfig();
    return {
      provider: this.name,
      host: cfg.host,
      port: cfg.port,
      from: cfg.from,
      configured: cfg.configured,
      mode: cfg.configured ? 'mailtrap-smtp' : 'sandbox-preview'
    };
  }

  /**
   * Builds a Nodemailer transporter for Mailtrap SMTP (or JSON preview fallback).
   */
  _createTransporter(cfg) {
    if (cfg.configured) {
      return nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        auth: {
          user: cfg.user,
          pass: cfg.pass
        }
      });
    }

    // Safe local sandbox transport when MAIL_USER/MAIL_PASS are not yet set in .env
    return nodemailer.createTransport({
      jsonTransport: true
    });
  }

  /**
   * Verifies live SMTP connectivity to Mailtrap.io.
   */
  async verifyConnection() {
    const cfg = this._readEnvConfig();
    if (!cfg.configured) {
      return {
        ok: false,
        mode: 'sandbox-preview',
        message: 'Mailtrap credentials (MAIL_USER, MAIL_PASS) are not yet set in .env.'
      };
    }

    const transporter = this._createTransporter(cfg);
    await transporter.verify();
    return {
      ok: true,
      mode: 'mailtrap-smtp',
      message: `Connected to ${cfg.host}:${cfg.port}`
    };
  }

  /**
   * Dispatches an email through Mailtrap.io SMTP (or preview transport if unconfigured).
   */
  async sendMail({ to, subject, text, html, from }) {
    const cfg = this._readEnvConfig();
    const transporter = this._createTransporter(cfg);

    const mailOptions = {
      from: from || cfg.from,
      to,
      subject,
      text,
      html
    };

    const info = await transporter.sendMail(mailOptions);

    return {
      success: true,
      provider: this.name,
      mode: cfg.configured ? 'mailtrap-smtp' : 'sandbox-preview',
      configured: cfg.configured,
      messageId: info.messageId || `mailtrap-${Date.now()}`,
      to,
      subject,
      from: mailOptions.from,
      accepted: info.accepted || [to],
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new MailtrapProvider();
