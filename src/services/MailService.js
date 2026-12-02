const fs = require('fs');
const path = require('path');
const mailtrapProvider = require('../providers/MailtrapProvider');

const logsDir = path.join(__dirname, '..', '..', 'logs');
const mailLogsPath = path.join(logsDir, 'mail.logs');

/**
 * MailService (Service Layer: Controller -> Service -> Provider)
 *
 * Orchestrates domain-level email workflows (Admin Test, Registration Welcome,
 * Password Reset) and delegates actual transport delivery to the injected
 * provider (MailtrapProvider).
 */
class MailService {
  constructor(provider = mailtrapProvider) {
    this.provider = provider;
  }

  _ensureLogFile() {
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
    if (!fs.existsSync(mailLogsPath)) {
      fs.writeFileSync(
        mailLogsPath,
        '# Outgoing Mail Log (logs/mail.logs)\n# Format: [ISO_TIMESTAMP] TYPE | MODE | TO | SUBJECT | MESSAGE_ID\n',
        'utf-8'
      );
    }
  }

  _recordMailLog({ type, mode, to, subject, messageId, status = 'SENT' }) {
    try {
      this._ensureLogFile();
      const line = `[${new Date().toISOString()}] ${type} | ${status} (${mode}) | To: ${to} | Subject: ${subject} | ID: ${messageId}\n`;
      fs.appendFileSync(mailLogsPath, line, 'utf-8');
    } catch (err) {
      console.error('Failed to write to logs/mail.logs:', err.message);
    }
  }

  getStatus() {
    return this.provider.getConfigStatus();
  }

  getRecentLogs(limit = 12) {
    try {
      if (!fs.existsSync(mailLogsPath)) return [];
      const lines = fs
        .readFileSync(mailLogsPath, 'utf-8')
        .split('\n')
        .filter(l => l.trim() && !l.startsWith('#'));
      return lines.slice(-limit).reverse();
    } catch (_) {
      return [];
    }
  }

  /**
   * Step 4: Admin Panel Mail Test
   */
  async sendTestEmail({ to, subject, message, triggeredBy = 'admin' }) {
    const emailSubject = subject && subject.trim() ? subject.trim() : 'AlumniConnect — Mailtrap SMTP Test Email';
    const bodyMessage =
      message && message.trim()
        ? message.trim()
        : 'This is a live test email dispatched from the AlumniConnect Admin Panel via Controller -> MailService -> MailtrapProvider.';

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #F8FAFC; padding: 24px; border-radius: 14px; border: 1px solid #E2E8F0;">
        <div style="background: linear-gradient(135deg, #4F46E5, #0284C7); color: #FFFFFF; padding: 22px 24px; border-radius: 10px; margin-bottom: 20px;">
          <h2 style="margin: 0; font-size: 20px;">🎓 AlumniConnect — Mailtrap Test</h2>
          <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">Controller → MailService → MailtrapProvider</p>
        </div>
        <p style="color: #0F172A; font-size: 15px; line-height: 1.6;">${bodyMessage}</p>
        <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 14px; margin-top: 18px; font-size: 13px; color: #475569;">
          <div><strong>Triggered By:</strong> ${triggeredBy}</div>
          <div><strong>Recipient:</strong> ${to}</div>
          <div><strong>Timestamp:</strong> ${new Date().toISOString()}</div>
        </div>
      </div>
    `;

    const result = await this.provider.sendMail({
      to,
      subject: emailSubject,
      text: `${emailSubject}\n\n${bodyMessage}\n\nTriggered By: ${triggeredBy}`,
      html
    });

    this._recordMailLog({
      type: 'ADMIN_TEST',
      mode: result.mode,
      to,
      subject: emailSubject,
      messageId: result.messageId
    });

    return result;
  }

  /**
   * Step 5 (Register): Welcome Email upon new user sign-up
   */
  async sendWelcomeEmail(user) {
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const subject = `Welcome to AlumniConnect, ${user.username}! 🎓`;
    const text = [
      `Hello ${user.username},`,
      '',
      'Welcome to AlumniConnect — the University Alumni & Career Network!',
      `Your account has been created with the role: ${(user.role || 'user').toUpperCase()}.`,
      '',
      `Explore Job Postings: ${appUrl}/job-postings`,
      `Manage Your Profile: ${appUrl}/profile`,
      '',
      'Best regards,',
      'AlumniConnect Team'
    ].join('\n');

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #F8FAFC; padding: 24px; border-radius: 14px; border: 1px solid #E2E8F0;">
        <div style="background: linear-gradient(135deg, #0F172A, #4F46E5); color: #FFFFFF; padding: 24px; border-radius: 10px; margin-bottom: 20px;">
          <h2 style="margin: 0; font-size: 22px;">🎓 Welcome to AlumniConnect!</h2>
          <p style="margin: 6px 0 0; font-size: 13px; color: #CBD5E1;">Bridging Academic Heritage with Lifelong Career Impact.</p>
        </div>
        <p style="color: #0F172A; font-size: 15px;">Hello <strong>${user.username}</strong>,</p>
        <p style="color: #475569; font-size: 14.5px; line-height: 1.6;">
          Your account has been successfully registered on AlumniConnect with role <strong>${(user.role || 'user').toUpperCase()}</strong>.
          You can now browse curated career opportunities, submit applications, and manage your graduate profile.
        </p>
        <div style="margin: 22px 0;">
          <a href="${appUrl}/profile" style="display: inline-block; background: #4F46E5; color: #FFFFFF; padding: 11px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">Open My Profile →</a>
        </div>
        <p style="color: #94A3B8; font-size: 12px;">Sent via AlumniConnect MailService (MailtrapProvider)</p>
      </div>
    `;

    const result = await this.provider.sendMail({
      to: user.email,
      subject,
      text,
      html
    });

    this._recordMailLog({
      type: 'REGISTER_WELCOME',
      mode: result.mode,
      to: user.email,
      subject,
      messageId: result.messageId
    });

    return result;
  }

  /**
   * Step 5 (Reset Password): Password reset email with single-use secure link
   */
  async sendPasswordResetEmail({ user, resetUrl, token }) {
    const subject = 'AlumniConnect — Password Reset Request 🔐';
    const text = [
      `Hello ${user.username},`,
      '',
      'We received a request to reset your AlumniConnect account password.',
      `Click the link below to set a new password (valid for 1 hour):`,
      resetUrl,
      '',
      `Reset Token: ${token}`,
      '',
      'If you did not request a password reset, you can safely ignore this email.'
    ].join('\n');

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #F8FAFC; padding: 24px; border-radius: 14px; border: 1px solid #E2E8F0;">
        <div style="background: linear-gradient(135deg, #0F172A, #0284C7); color: #FFFFFF; padding: 22px 24px; border-radius: 10px; margin-bottom: 20px;">
          <h2 style="margin: 0; font-size: 20px;">🔐 Password Reset Request</h2>
          <p style="margin: 6px 0 0; font-size: 13px; color: #E0F2FE;">AlumniConnect Security Notification</p>
        </div>
        <p style="color: #0F172A; font-size: 15px;">Hello <strong>${user.username}</strong>,</p>
        <p style="color: #475569; font-size: 14.5px; line-height: 1.6;">
          We received a request to reset your password. Use the secure button below to set a new password. This link expires in <strong>1 hour</strong>.
        </p>
        <div style="margin: 22px 0;">
          <a href="${resetUrl}" style="display: inline-block; background: #4F46E5; color: #FFFFFF; padding: 12px 22px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 14px;">Reset My Password →</a>
        </div>
        <div style="background: #F1F5F9; padding: 12px; border-radius: 8px; font-family: monospace; font-size: 12px; color: #334155; word-break: break-all;">
          <strong>Reset URL:</strong> ${resetUrl}<br/>
          <strong>Token:</strong> ${token}
        </div>
        <p style="color: #94A3B8; font-size: 12px; margin-top: 16px;">If you did not request this, you can safely ignore this message.</p>
      </div>
    `;

    const result = await this.provider.sendMail({
      to: user.email,
      subject,
      text,
      html
    });

    this._recordMailLog({
      type: 'PASSWORD_RESET',
      mode: result.mode,
      to: user.email,
      subject,
      messageId: result.messageId
    });

    return result;
  }
}

module.exports = new MailService();
