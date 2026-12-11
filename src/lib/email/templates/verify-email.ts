interface VerifyEmailTemplateInput {
  name: string | null;
  verifyUrl: string;
  expiresInHours: number;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function verifyEmailTemplate({ name, verifyUrl, expiresInHours }: VerifyEmailTemplateInput) {
  const greeting = name ? `Hi ${name},` : "Hi,";
  const safeUrl = escapeHtml(verifyUrl);

  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#0a0a0a;font-family:Arial,sans-serif;color:#e5e5e5;">
    <table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#171717;border:1px solid #262626;border-radius:12px;">
      <tr><td style="padding:32px;">
        <h1 style="margin:0 0 16px;font-size:20px;color:#fafafa;">Verify your email</h1>
        <p style="margin:0 0 16px;line-height:1.5;">${escapeHtml(greeting)}</p>
        <p style="margin:0 0 24px;line-height:1.5;">Thanks for signing up for DevStash. Confirm your email address to start using your account.</p>
        <a href="${safeUrl}" style="display:inline-block;padding:10px 20px;background:#fafafa;color:#0a0a0a;border-radius:8px;text-decoration:none;font-weight:bold;">Verify email</a>
        <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#a3a3a3;">This link expires in ${expiresInHours} hours. If you didn't create an account, you can ignore this email.</p>
        <p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#737373;word-break:break-all;">Or paste this link into your browser:<br>${safeUrl}</p>
      </td></tr>
    </table>
  </body>
</html>`;

  const text = `${greeting}

Thanks for signing up for DevStash. Confirm your email address by opening this link:

${verifyUrl}

This link expires in ${expiresInHours} hours. If you didn't create an account, you can ignore this email.`;

  return { subject: "Verify your DevStash email", html, text };
}
