import nodemailer from "nodemailer";

export const outbox = []; // in tests, emails land here instead of on the internet

export const sendResetLink = async (user, link) => {
  const mail = {
    from: `Rythmpaata <${process.env.EMAIL_FROM || process.env.EMAIL_USERNAME}>`,
    to: user.email,
    subject: "Reset your Rythmpaata password",
    text: `Hi ${user.name},

Open this link to choose a new password. It works for 15 minutes:
${link}

If you did not ask for this, you can ignore this email.`,
  };
  if (process.env.NODE_ENV === "test") return outbox.push(mail);

  const transport = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    auth: { user: process.env.EMAIL_USERNAME, pass: process.env.EMAIL_PASSWORD },
  });
  return transport.sendMail(mail);
};
