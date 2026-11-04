import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import nodemailer, { type Transporter } from "nodemailer";
import { PasswordResetConfig } from "./password-reset.config.js";
import { renderResetMail } from "./reset-mail.template.js";

@Injectable()
export class ResetMailSender implements OnModuleDestroy {
  private transport?: Transporter;

  constructor(private readonly config: PasswordResetConfig) {}

  async send(email: string, token: string, requestId: string) {
    this.config.assertSmtpReady();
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

    const link = `${this.config.webOrigin}/reset-password#token=${encodeURIComponent(token)}`;

    await this.transport.sendMail({
      from: this.config.from,
      to: { address: email, name: "" },
      messageId: `<reset-${requestId}@dwell.local>`,
      subject: "Đặt lại mật khẩu Dwell",
      text: `Bạn vừa yêu cầu đặt lại mật khẩu Dwell.\n\nMở liên kết sau trong vòng 15 phút:\n${link}\n\nLiên kết chỉ dùng được một lần. Nếu không yêu cầu, bạn có thể bỏ qua email này. Không chia sẻ liên kết cho người khác.`,
      html: renderResetMail(link),
    });
  }

  onModuleDestroy() {
    this.transport?.close();
  }
}
