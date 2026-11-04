export const RESET_LOGO_CID = "dwell-logo@dwell";

export function renderResetMail(link: string) {
  const safeLink = link
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Đặt lại mật khẩu Dwell</title></head>
<body style="margin:0;padding:0;background-color:#f4f6fa;color:#1b3358;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all">Đặt mật khẩu mới cho tài khoản Dwell. Liên kết có hiệu lực 15 phút.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f6fa">
    <tr><td align="center" style="padding:28px 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e1e6ee;border-radius:16px;overflow:hidden">
        <tr><td style="height:5px;background-color:#ffca28;font-size:0;line-height:0">&nbsp;</td></tr>
        <tr><td style="padding:28px 28px 22px;border-bottom:1px solid #edf0f5">
          <img src="cid:${RESET_LOGO_CID}" alt="Dwell" width="108" height="49" style="display:block;width:108px;height:49px;border:0;object-fit:contain">
        </td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 14px;font-size:24px;line-height:32px;font-weight:700;color:#1b3358">Đặt lại mật khẩu</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:24px;color:#52627a">Bạn vừa yêu cầu đặt lại mật khẩu tài khoản Dwell. Nhấn nút bên dưới để tạo mật khẩu mới.</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr><td align="center" bgcolor="#1b3358" style="border-radius:10px;mso-padding-alt:15px 24px">
              <a href="${safeLink}" style="display:block;padding:15px 24px;border:1px solid #1b3358;border-radius:10px;font-size:15px;line-height:22px;font-weight:700;text-decoration:none;color:#ffffff">Đặt mật khẩu mới &rarr;</a>
            </td></tr>
          </table>
          <p style="margin:18px 0 24px;text-align:center;font-size:13px;line-height:20px;color:#63728a">Có hiệu lực <strong style="color:#1b3358">15 phút</strong> &nbsp;&middot;&nbsp; Chỉ sử dụng một lần</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td style="padding:14px 16px;background-color:#fff9e8;border-left:3px solid #ffca28;border-radius:6px;font-size:13px;line-height:21px;color:#665527">Nếu không gửi yêu cầu này, bạn có thể bỏ qua email. Mật khẩu hiện tại vẫn giữ nguyên. Không chia sẻ liên kết với người khác.</td></tr>
          </table>
          <p style="margin:24px 0 6px;font-size:12px;line-height:19px;color:#778399">Nút không hoạt động? Sao chép liên kết này vào trình duyệt:</p>
          <p style="margin:0;font-size:12px;line-height:19px;word-break:break-all;overflow-wrap:anywhere"><a href="${safeLink}" style="color:#1b3358;text-decoration:underline;word-break:break-all">${safeLink}</a></p>
        </td></tr>
        <tr><td align="center" style="padding:18px 24px;background-color:#f8f9fc;border-top:1px solid #edf0f5;font-size:12px;line-height:19px;color:#778399">Dwell &middot; Tìm nơi thuộc về<br>Email tự động, vui lòng không trả lời.</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
