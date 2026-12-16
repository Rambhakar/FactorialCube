
import nodemailer from "nodemailer";
import { env } from "../config/env.js";

interface SendEmailInput {
   to: string;
   subject: string;
   text: string;
   html: string;
}

const transporter =
   env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD
      ? nodemailer.createTransport({
         host: env.SMTP_HOST,
         port: env.SMTP_PORT || 587,
         secure: (env.SMTP_PORT || 587) === 465,
         auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASSWORD,
         },
      })
      : null;

export async function sendEmail(
   input: SendEmailInput
): Promise<boolean> {
   if (!transporter) {
      console.warn("Email skipped: SMTP configuration is missing.");
      return false;
   }

   try {
      await transporter.sendMail({
         from: env.EMAIL_FROM || env.SMTP_USER,
         to: input.to,
         subject: input.subject,
         text: input.text,
         html: input.html,
      });

      return true;
   } catch (error) {
      console.error("Email delivery failed:", error);
      return false;
   }
}
