import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import nodemailer, { type Transporter } from "nodemailer";
import { readFile } from "node:fs/promises";
import { PasswordResetConfig } from "./password-reset.config.js";
import { renderResetMail, RESET_LOGO_CID } from "./reset-mail.template.js";
@Injectable()
export class ResetMailSender implements OnModuleDestroy {
  private transport?: Transporter;
  private logo?: Promise<Buffer>;
  constructor(private readonly config: PasswordResetConfig) {}
  async send(email: string, token: string, requestId: string) {
    this.transport ??= nodemailer.createTransport({
      host: this.config.smtpHost,
      port: this.config.smtpPort,
      secure: this.config.smtpSecure,
      requireTLS:
        !["localhost", "127.0.0.1", "::1"].includes(this.config.smtpHost) &&
        !this.config.smtpSecure,
      auth: this.config.smtpUser
        ? { user: this.config.smtpUser, pass: this.config.smtpPassword }
        : undefined,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    // Fragment is never sent in HTTP requests/referrers or recorded by server access logs.
    const link = `${this.config.webOrigin}/reset-password#token=${encodeURIComponent(token)}`;
    if (!this.config.logoUrl)
      this.logo ??= readFile(
        new URL("./assets/dwell-logo.png", import.meta.url),
      );
    await this.transport.sendMail({
      from: this.config.from,
      to: { address: email, name: "" },
      messageId: `<reset-${requestId}@dwell.local>`,
      subject: "Đặt lại mật khẩu Dwell",
      text: `Bạn vừa yêu cầu đặt lại mật khẩu Dwell.\n\nMở liên kết sau trong vòng 15 phút:\n${link}\n\nLiên kết chỉ dùng được một lần. Nếu không yêu cầu, bạn có thể bỏ qua email này. Không chia sẻ liên kết cho người khác.`,
      html: renderResetMail(link, this.config.logoUrl || undefined),
      attachments: this.config.logoUrl
        ? []
        : [
            {
              filename: "dwell-logo.png",
              content: await this.logo,
              contentType: "image/png",
              cid: RESET_LOGO_CID,
              contentDisposition: "inline",
            },
          ],
    });
  }
  onModuleDestroy() {
    this.transport?.close();
  }
}
