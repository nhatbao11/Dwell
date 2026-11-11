import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import type { AuthPrincipal } from "../auth/auth.interface.js";
import {
  AdminUpdateFeedbackDto,
  CreateFeedbackDto,
  UpdateUserFeedbackDto,
} from "./feedback.dto.js";
import { FeedbackService } from "./feedback.service.js";

@ApiTags("Feedback")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("feedback")
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Get()
  @Roles("TENANT", "LANDLORD", "ADMIN")
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({
    summary: "Danh sách phản hồi, lịch sử xử lý và đối tượng tham chiếu",
  })
  @ApiResponse({ status: 200, description: "Dữ liệu phản hồi của tài khoản" })
  list(@CurrentUser() actor: AuthPrincipal) {
    return this.feedback.list(actor);
  }

  @Post()
  @Roles("TENANT", "LANDLORD")
  @HttpCode(201)
  @ApiOperation({ summary: "Gửi phản hồi mới từ Người thuê hoặc Chủ nhà" })
  @ApiResponse({ status: 201, description: "Phản hồi đã được tiếp nhận" })
  create(@CurrentUser() actor: AuthPrincipal, @Body() body: CreateFeedbackDto) {
    return this.feedback.create(actor, body);
  }

  @Patch(":id")
  @Roles("TENANT", "LANDLORD")
  @HttpCode(200)
  @ApiOperation({
    summary: "Bổ sung thông tin, yêu cầu mở lại hoặc đánh giá phản hồi",
  })
  @ApiResponse({ status: 200, description: "Đã cập nhật phản hồi" })
  userUpdate(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id") id: string,
    @Body() body: UpdateUserFeedbackDto,
  ) {
    return this.feedback.userUpdate(actor, id, body);
  }

  @Patch(":id/admin")
  @Roles("ADMIN")
  @HttpCode(200)
  @ApiOperation({
    summary: "Quản trị viên trả lời, ghi chú hoặc cập nhật trạng thái phản hồi",
  })
  @ApiResponse({ status: 200, description: "Đã cập nhật phản hồi bởi Admin" })
  adminUpdate(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id") id: string,
    @Body() body: AdminUpdateFeedbackDto,
  ) {
    return this.feedback.adminUpdate(actor, id, body);
  }
}
