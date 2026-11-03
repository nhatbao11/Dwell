import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";

/** Never serialize an unknown exception, stack trace or provider error to clients. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const payload =
      exception instanceof HttpException ? exception.getResponse() : null;
    let message = "Internal server error";
    let details: string[] | undefined;
    if (status < 500) {
      if (typeof payload === "string") message = payload;
      else if (payload && typeof payload === "object" && "message" in payload) {
        if (Array.isArray(payload.message)) {
          details = payload.message.filter(
            (item): item is string => typeof item === "string",
          );
          message = "Request validation failed";
        } else if (typeof payload.message === "string")
          message = payload.message;
      }
    } else {
      this.logger.error(
        "Unhandled server error",
        exception instanceof Error ? exception.stack : undefined,
      );
    }
    const defaultCode =
      status === 400
        ? "VALIDATION_ERROR"
        : status === 401
          ? "UNAUTHORIZED"
          : status === 403
            ? "FORBIDDEN"
            : status === 404
              ? "NOT_FOUND"
              : status >= 500
                ? "INTERNAL_ERROR"
                : `HTTP_${status}`;
    const code =
      status < 500 &&
      payload &&
      typeof payload === "object" &&
      "code" in payload &&
      typeof payload.code === "string"
        ? payload.code
        : defaultCode;
    this.adapterHost.httpAdapter.reply(
      host.switchToHttp().getResponse<unknown>(),
      {
        success: false,
        error: { code, message, ...(details ? { details } : {}) },
      },
      status,
    );
  }
}
