import "server-only";
import nodemailer from "nodemailer";

let transport: nodemailer.Transporter | null = null;

export async function sendMail(to: string, subject: string, text: string) {
  const smtp = process.env.SMTP_URL;
  if (!smtp) {
    console.info(`[mail:dev] to=${to} subject="${subject}"\n${text}\n`);
    return;
  }
  transport ??= nodemailer.createTransport(smtp);
  await transport.sendMail({ from: process.env.MAIL_FROM || "StoreHub <no-reply@storehub.local>", to, subject, text });
}
