import { neon } from '@neondatabase/serverless';
import nodemailer from 'nodemailer';
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { name, email, message } = req.body;
  if (!name || !email || !message) return res.status(400).json({ error: 'Missing fields' });

  try {
    // 1. I-save sa Database
    const dbUrl = (process.env.DATABASE_URL || '').replace(/['"]/g, '').trim();
    const sql = neon(dbUrl);
    await sql`INSERT INTO contact_messages (name, email, message) VALUES (${name}, ${email}, ${message})`;
    console.log('✅ Data saved to Neon DB');

    // 2. Mag-send gamit ang Gmail SMTP
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASSWORD;

    if (!gmailUser || !gmailPass) {
      throw new Error('Gmail credentials are missing from .env');
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    await transporter.sendMail({
      from: `"Portfolio Contact" <${gmailUser}>`,
      to: gmailUser,
      replyTo: email,
      subject: `New Message from ${name}`,
      html: `
        <div style="background-color: #f4f4f5; padding: 40px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); border: 1px solid #e4e4e7;">
            
            <!-- Header (Black) -->
            <div style="background-color: #09090b; padding: 24px 32px; text-align: left;">
              <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.5px;">
                Portfolio Contact
              </h1>
            </div>

            <!-- Body (White) -->
            <div style="padding: 32px;">
              <p style="color: #71717a; font-size: 14px; margin-top: 0; margin-bottom: 24px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">
                New Message Received
              </p>
              
              <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
                <tr>
                  <td style="padding-bottom: 16px; width: 80px; vertical-align: top;">
                    <span style="color: #a1a1aa; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Name</span>
                  </td>
                  <td style="padding-bottom: 16px; vertical-align: top;">
                    <span style="color: #18181b; font-size: 16px; font-weight: 500;">${name}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding-bottom: 16px; width: 80px; vertical-align: top;">
                    <span style="color: #a1a1aa; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Email</span>
                  </td>
                  <td style="padding-bottom: 16px; vertical-align: top;">
                    <a href="mailto:${email}" style="color: #09090b; font-size: 16px; font-weight: 500; text-decoration: none; border-bottom: 1px solid #d4d4d8; padding-bottom: 1px;">${email}</a>
                  </td>
                </tr>
              </table>

              <hr style="border: none; border-top: 1px solid #f4f4f5; margin: 0 0 24px 0;" />

              <!-- Message Box (Gray) -->
              <div style="background-color: #fafafa; border-left: 3px solid #09090b; padding: 20px; border-radius: 0 4px 4px 0;">
                <p style="color: #3f3f46; font-size: 15px; line-height: 1.7; margin: 0; white-space: pre-wrap;">${message}</p>
              </div>
            </div>

            <!-- Footer (Light Gray) -->
            <div style="background-color: #fafafa; padding: 16px 32px; border-top: 1px solid #e4e4e7; text-align: center;">
              <p style="color: #a1a1aa; font-size: 12px; margin: 0;">
                Sent automatically from your portfolio contact form.
              </p>
            </div>

          </div>
        </div>
      `,
    });

    console.log('✅ Email sent successfully via Gmail SMTP!');
    return res.status(200).json({ ok: true });

  } catch (error) {
    console.error('❌ API Error:', error);
    return res.status(500).json({ error: 'Failed to process request' });
  }
}