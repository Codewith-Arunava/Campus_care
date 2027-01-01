import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

export async function sendMail({ to, subject, text }) {
  if (!to) return { sent: false, reason: 'No recipient email' };
  const tx = getTransporter();
  if (!tx) {
    console.log(`[Email Alert (SMTP not configured)] To: ${to} | Subject: ${subject} | ${text}`);
    return { sent: false, simulated: true };
  }
  try {
    await tx.sendMail({
      from: process.env.SMTP_FROM || 'Campus Care <noreply@campuscare.edu>',
      to,
      subject,
      text,
    });
    return { sent: true };
  } catch (err) {
    console.error('Email send error:', err);
    return { sent: false, reason: err.message };
  }
}
