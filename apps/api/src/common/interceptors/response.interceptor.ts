import { PaginatedResult } from "../pagination/paginated-result.js";
import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from "@nestjs/common";
import { map } from "rxjs/operators";

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler) {
    return next
      .handle()
      .pipe(
        map((data: unknown) =>
          data instanceof PaginatedResult
            ? { success: true, data: data.data, meta: data.meta }
            : { success: true, data },
        ),
      );
  }
}
