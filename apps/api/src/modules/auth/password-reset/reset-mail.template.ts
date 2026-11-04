export function renderResetMail(link: string) {
  const safeLink = link
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Đặt lại mật khẩu Dwell</title></head>
<body style="margin:0;padding:0;background-color:#f4f6fa;color:#1b3358;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all">Đặt mật khẩu mới cho tài khoản Dwell. Liên kết có hiệu lực 15 phút.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f6fa">
    <tr><td align="center" style="padding:32px 16px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
        <tr><td style="padding:28px 24px">
          <div style="font-size:18px;font-weight:700;color:#1b3358;margin-bottom:16px">🏠 Dwell</div>
          <h1 style="margin:0 0 12px;font-size:20px;line-height:28px;font-weight:700;color:#1b3358">Yêu cầu đặt lại mật khẩu</h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:22px;color:#475569">Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản Dwell. Bấm vào nút bên dưới để tạo mật khẩu mới:</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px">
            <tr><td align="center" bgcolor="#1b3358" style="border-radius:8px">
              <a href="${safeLink}" style="display:inline-block;padding:12px 24px;background-color:#1b3358;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;color:#ffffff">Đặt lại mật khẩu &rarr;</a>
            </td></tr>
          </table>
          <p style="margin:0 0 16px;font-size:13px;line-height:20px;color:#64748b">Liên kết này có hiệu lực trong <strong>15 phút</strong> và chỉ sử dụng được 1 lần.</p>
          <p style="margin:0;font-size:12px;line-height:18px;color:#94a3b8">Nếu không phải bạn yêu cầu, vui lòng bỏ qua email này. Mật khẩu hiện tại của bạn vẫn an toàn.</p>
        </td></tr>
        <tr><td align="center" style="padding:14px 24px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8">
          Dwell &middot; Nền tảng thuê trọ &amp; Chỗ ở KCN
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
