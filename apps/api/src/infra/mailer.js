import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

let transporter = null;

export function getMailer() {
  if (!transporter) {
    const transportConfig = {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      ignoreTLS: env.NODE_ENV !== 'production',
    };

    if (env.SMTP_USER && env.SMTP_PASS) {
      transportConfig.auth = {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      };
    }

    transporter = nodemailer.createTransport(transportConfig);
  }
  return transporter;
}

/**
 * Send an email using configured transporter
 * In dev / test, failures are caught and logged without crashing
 */
export async function sendEmail({ to, subject, text, html }) {
  try {
    const mailer = getMailer();
    const info = await mailer.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    });
    logger.info({ messageId: info.messageId, to, subject }, 'Email sent successfully');
    return info;
  } catch (error) {
    logger.error({ error: error.message, to, subject }, 'Failed to send email');
    if (env.NODE_ENV === 'test') {
      // In test environment, do not crash if SMTP is offline
      return { messageId: 'test-mock-id', mock: true };
    }
    throw error;
  }
}

/**
 * Send email verification link
 */
export async function sendVerificationEmail({ to, name, token }) {
  const verifyUrl = `${process.env.APP_URL || 'http://localhost:3000'}/verify-email?token=${token}`;
  const subject = 'Verify your Dormio account';
  const text = `Hi ${name},\n\nPlease verify your Dormio account by clicking the following link:\n${verifyUrl}\n\nThis link will expire in 24 hours.\n\nBest,\nThe Dormio Team`;
  const html = `
    <div style="font-family: sans-serif; line-height: 1.5; color: #0f172a; max-width: 600px; margin: 0 auto; padding: 24px;">
      <h2 style="color: #ea580c; margin-bottom: 16px;">Welcome to Dormio</h2>
      <p>Hi ${name},</p>
      <p>Please verify your email address to complete your account setup and explore verified stays and messes.</p>
      <div style="margin: 28px 0;">
        <a href="${verifyUrl}" style="background-color: #ea580c; color: #ffffff; padding: 12px 24px; border-radius: 9999px; text-decoration: none; font-weight: 600; display: inline-block;">Verify Email Address</a>
      </div>
      <p style="color: #64748b; font-size: 14px;">If the button above does not work, copy and paste this link into your browser:<br/><a href="${verifyUrl}" style="color: #ea580c;">${verifyUrl}</a></p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 32px;">This link expires in 24 hours. If you did not create a Dormio account, you can safely ignore this email.</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html });
}

/**
 * Send password reset link
 */
export async function sendPasswordResetEmail({ to, name, token }) {
  const resetUrl = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
  const subject = 'Reset your Dormio password';
  const text = `Hi ${name},\n\nYou requested a password reset for your Dormio account. Click the link below to set a new password:\n${resetUrl}\n\nThis link expires in 1 hour.\n\nIf you did not request this, please secure your account immediately.\n\nBest,\nThe Dormio Team`;
  const html = `
    <div style="font-family: sans-serif; line-height: 1.5; color: #0f172a; max-width: 600px; margin: 0 auto; padding: 24px;">
      <h2 style="color: #ea580c; margin-bottom: 16px;">Reset Your Dormio Password</h2>
      <p>Hi ${name},</p>
      <p>We received a request to reset your password. Click the button below to choose a new password:</p>
      <div style="margin: 28px 0;">
        <a href="${resetUrl}" style="background-color: #ea580c; color: #ffffff; padding: 12px 24px; border-radius: 9999px; text-decoration: none; font-weight: 600; display: inline-block;">Reset Password</a>
      </div>
      <p style="color: #64748b; font-size: 14px;">If the button above does not work, copy and paste this link:<br/><a href="${resetUrl}" style="color: #ea580c;">${resetUrl}</a></p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 32px;">This link expires in 1 hour. If you didn't request a reset, you can ignore this email.</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html });
}

/**
 * Send membership invitation email
 */
export async function sendInviteEmail({ to, role, propertyName, orgName, token }) {
  const inviteUrl = `${process.env.APP_URL || 'http://localhost:3000'}/invites/${token}`;
  const entityName = propertyName || orgName || 'Dormio Workspace';
  const subject = `You've been invited to join ${entityName} on Dormio`;
  const text = `You have been invited to join ${entityName} as ${role}.\n\nClick the link to accept your invitation:\n${inviteUrl}\n\nThis invitation expires in 7 days.\n\nBest,\nThe Dormio Team`;
  const html = `
    <div style="font-family: sans-serif; line-height: 1.5; color: #0f172a; max-width: 600px; margin: 0 auto; padding: 24px;">
      <h2 style="color: #ea580c; margin-bottom: 16px;">Invitation to ${entityName}</h2>
      <p>You have been invited to join <strong>${entityName}</strong> on Dormio with the role of <strong>${role}</strong>.</p>
      <div style="margin: 28px 0;">
        <a href="${inviteUrl}" style="background-color: #ea580c; color: #ffffff; padding: 12px 24px; border-radius: 9999px; text-decoration: none; font-weight: 600; display: inline-block;">Accept Invitation</a>
      </div>
      <p style="color: #64748b; font-size: 14px;">Link:<br/><a href="${inviteUrl}" style="color: #ea580c;">${inviteUrl}</a></p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 32px;">This invitation expires in 7 days.</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html });
}
