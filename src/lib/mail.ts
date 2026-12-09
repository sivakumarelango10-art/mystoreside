import "server-only";
import nodemailer from "nodemailer";

let transport: nodemailer.Transporter | null = null;

/** True when emails really leave the server. In development without SMTP they are printed to the log instead. */
export function mailConfigured() {
  return Boolean(process.env.SMTP_URL);
}

type MailOptions = { html?: string; headers?: Record<string, string>; fromName?: string };

export async function sendMail(to: string, subject: string, text: string, opts: MailOptions = {}) {
  const smtp = process.env.SMTP_URL;
  if (!smtp) {
    console.info(`[mail:dev] to=${to} subject="${subject}"\n${text}\n`);
    return;
  }
  transport ??= nodemailer.createTransport(smtp);
  const from = process.env.MAIL_FROM || "Storehub <no-reply@storehub.local>";
  // A store's campaigns go out under the store's name, from the platform's own (verified) address.
  const address = from.match(/<([^>]+)>/)?.[1] ?? from;
  const name = opts.fromName?.replace(/["\\<>\r\n]/g, "").slice(0, 60);
  await transport.sendMail({ from: name ? `"${name}" <${address}>` : from, to, subject, text, html: opts.html, headers: opts.headers });
}
