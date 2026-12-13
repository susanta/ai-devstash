import { escapeHtml } from "@/lib/email/templates/escape-html";

interface ResetPasswordTemplateInput {
  name: string | null;
  resetUrl: string;
  expiresInMinutes: number;
}

export function resetPasswordTemplate({
  name,
  resetUrl,
  expiresInMinutes,
}: ResetPasswordTemplateInput) {
  const greeting = name ? `Hi ${name},` : "Hi,";
  const safeUrl = escapeHtml(resetUrl);
  const expiry = `This link expires in ${expiresInMinutes} minutes and can only be used once. If you didn't ask to reset your password, you can ignore this email; your password won't change.`;

  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#0a0a0a;font-family:Arial,sans-serif;color:#e5e5e5;">
    <table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#171717;border:1px solid #262626;border-radius:12px;">
      <tr><td style="padding:32px;">
        <h1 style="margin:0 0 16px;font-size:20px;color:#fafafa;">Reset your password</h1>
        <p style="margin:0 0 16px;line-height:1.5;">${escapeHtml(greeting)}</p>
        <p style="margin:0 0 24px;line-height:1.5;">We got a request to reset the password for your DevStash account. Choose a new password with the button below.</p>
        <a href="${safeUrl}" style="display:inline-block;padding:10px 20px;background:#fafafa;color:#0a0a0a;border-radius:8px;text-decoration:none;font-weight:bold;">Reset password</a>
        <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#a3a3a3;">${escapeHtml(expiry)}</p>
        <p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#737373;word-break:break-all;">Or paste this link into your browser:<br>${safeUrl}</p>
      </td></tr>
    </table>
  </body>
</html>`;

  const text = `${greeting}

We got a request to reset the password for your DevStash account. Choose a new password by opening this link:

${resetUrl}

${expiry}`;

  return { subject: "Reset your DevStash password", html, text };
}
