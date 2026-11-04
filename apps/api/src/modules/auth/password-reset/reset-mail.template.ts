export function renderResetMail(link: string) {
  const safeLink = link
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Đặt lại mật khẩu</title></head>
<body style="margin:0;padding:24px 12px;background-color:#f5f7fa;color:#202938;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:420px;margin:0 auto;background-color:#ffffff;border:1px solid #e1e6ed;border-top:4px solid #fdcb27;border-radius:10px">
    <tr><td style="padding:24px">
      <h1 style="margin:0 0 10px;font-size:18px;line-height:24px;font-weight:700;color:#193158">Đặt lại mật khẩu</h1>
      <p style="margin:0 0 18px;font-size:14px;line-height:20px;color:#596779">Nhấn vào nút bên dưới để tạo mật khẩu mới (hiệu lực 15 phút, dùng 1 lần):</p>
      <a href="${safeLink}" style="display:inline-block;padding:10px 20px;background-color:#193158;border-left:4px solid #fdcb27;border-radius:6px;font-size:14px;font-weight:600;text-decoration:none;color:#ffffff">Đặt mật khẩu mới</a>
      <p style="margin:18px 0 0;font-size:12px;line-height:18px;color:#596779">Nếu không phải bạn yêu cầu, hãy bỏ qua email này.</p>
    </td></tr>
  </table>
</body>
</html>`;
}
