const nodemailer = require("nodemailer");

let transporter = null;

const initializeTransporter = async () => {
  if (transporter) return transporter;

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailPass) {
    console.warn("Gmail credentials not configured. Emails will be logged to console.");
    return null;
  }

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
  });

  // Verify connection
  try {
    await transporter.verify();
    console.log("Gmail SMTP connection verified");
  } catch (error) {
    console.error("Gmail SMTP verification failed:", error.message);
    transporter = null;
  }

  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  console.log(`[EmailService] Attempting to send email to: ${to}`);
  const transport = await initializeTransporter();

  if (!transport) {
    // Fallback: log to console
    console.log("=== EMAIL (fallback to console - no transport) ===");
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Text: ${text}`);
    console.log("================================");
    return { success: true, fallback: true };
  }

  console.log(`[EmailService] Transport ready, sending email...`);
  try {
    const info = await transport.sendMail({
      from: `"PickleMatch" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      html,
      text,
    });
    console.log("Email sent:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Failed to send email:", error);
    throw error;
  }
};

const sendVerificationEmail = async (email, code) => {
  const subject = "Your PickleMatch Verification Code";
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <tr>
          <td style="background: #ffffff; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
            <!-- Header -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding-bottom: 32px;">
                  <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #0f172a;">PickleMatch</h1>
                </td>
              </tr>
            </table>

            <!-- Main Content -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding-bottom: 24px;">
                  <h2 style="margin: 0 0 16px; font-size: 24px; font-weight: 600; color: #0f172a;">Verify your email</h2>
                  <p style="margin: 0; font-size: 16px; color: #64748b; line-height: 1.5;">
                    Thanks for signing up! Enter the 6-digit code below to verify your email address.
                  </p>
                </td>
              </tr>
            </table>

            <!-- Verification Code -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding: 32px 0;">
                  <div style="display: inline-block; background: #f0fdf4; border: 2px solid #84cc16; border-radius: 12px; padding: 24px 40px;">
                    <span style="font-size: 36px; font-weight: 700; color: #0f172a; letter-spacing: 8px; font-family: 'SF Mono', 'Monospace', monospace;">${code}</span>
                  </div>
                </td>
              </tr>
            </table>

            <!-- Expiry Info -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding-top: 24px;">
                  <p style="margin: 0; font-size: 14px; color: #94a3b8;">
                    This code expires in <strong>15 minutes</strong>. If you didn't request this, please ignore this email.
                  </p>
                </td>
              </tr>
            </table>

            <!-- Footer -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding-top: 32px; border-top: 1px solid #e2e8f0;">
                  <p style="margin: 0; font-size: 12px; color: #94a3b8;">
                    © ${new Date().getFullYear()} PickleMatch. All rights reserved.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const text = `
    PickleMatch - Verify your email
    
    Your verification code is: ${code}
    
    This code expires in 15 minutes. If you didn't request this, please ignore this email.
    
    © ${new Date().getFullYear()} PickleMatch
  `;

  return sendEmail({ to: email, subject, html, text });
};

const sendPasswordResetEmail = async (email, resetLink) => {
  const subject = "Reset your PickleMatch password";
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <tr>
          <td style="background: #ffffff; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
            <!-- Header -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding-bottom: 32px;">
                  <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #0f172a;">PickleMatch</h1>
                </td>
              </tr>
            </table>

            <!-- Main Content -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding-bottom: 24px;">
                  <h2 style="margin: 0 0 16px; font-size: 24px; font-weight: 600; color: #0f172a;">Reset your password</h2>
                  <p style="margin: 0; font-size: 16px; color: #64748b; line-height: 1.5;">
                    You requested to reset your password. Click the button below to create a new password.
                  </p>
                </td>
              </tr>
            </table>

            <!-- Reset Button -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding: 32px 0;">
                  <a href="${resetLink}" style="display: inline-block; background: #84cc16; color: #0f172a; font-weight: 600; font-size: 16px; text-decoration: none; padding: 16px 32px; border-radius: 8px; box-shadow: 0 2px 4px rgba(132, 204, 22, 0.3);">
                    Reset Password
                  </a>
                </td>
              </tr>
            </table>

            <!-- Expiry Info -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding-top: 24px;">
                  <p style="margin: 0; font-size: 14px; color: #94a3b8;">
                    This link expires in <strong>1 hour</strong>. If you didn't request this, please ignore this email.
                  </p>
                </td>
              </tr>
            </table>

            <!-- Fallback Link -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding-top: 16px;">
                  <p style="margin: 0; font-size: 13px; color: #94a3b8; word-break: break-all;">
                    Or copy this link: <br><a href="${resetLink}" style="color: #84cc16;">${resetLink}</a>
                  </p>
                </td>
              </tr>
            </table>

            <!-- Footer -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="text-align: center; padding-top: 32px; border-top: 1px solid #e2e8f0;">
                  <p style="margin: 0; font-size: 12px; color: #94a3b8;">
                    © ${new Date().getFullYear()} PickleMatch. All rights reserved.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const text = `
    PickleMatch - Reset your password
    
    You requested to reset your password. Click the link below to create a new password:
    
    ${resetLink}
    
    This link expires in 1 hour. If you didn't request this, please ignore this email.
    
    © ${new Date().getFullYear()} PickleMatch
  `;

  return sendEmail({ to: email, subject, html, text });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
};