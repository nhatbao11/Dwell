import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { AuthPrincipal } from "../auth/auth.interface.js";
import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import {
  AdminAppointmentCareDto,
  AppointmentActionDto,
  CreateAppointmentDto,
  CreateConversationDto,
  CursorPageDto,
  SendMessageDto,
} from "./communications.dto.js";
import { CommunicationsService } from "./communications.service.js";

@ApiTags("Communications")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class CommunicationsController {
  constructor(private readonly communications: CommunicationsService) {}

  @Post("conversations")
  @ApiOperation({ summary: "Tạo hoặc mở lại hội thoại theo tin cho thuê" })
  @ApiResponse({
    status: 404,
    description:
      "Tin đã ẩn/hết hạn, phòng không còn trống hoặc chủ tin bị khóa",
  })
  @ApiResponse({
    status: 409,
    description:
      "Hội thoại đã đóng hoặc clientMessageId đã dùng cho nội dung/hội thoại khác",
  })
  create(
    @CurrentUser() actor: AuthPrincipal,
    @Body() input: CreateConversationDto,
  ) {
    return this.communications.create(actor.user.id, input);
  }

  @Get("conversations")
  @ApiOperation({ summary: "Danh sách hội thoại của người dùng" })
  list(@CurrentUser() actor: AuthPrincipal, @Query() page: CursorPageDto) {
    return this.communications.list(actor.user.id, page);
  }

  @Get("conversations/:conversationId/messages")
  messages(
    @CurrentUser() actor: AuthPrincipal,
    @Param("conversationId", new ParseUUIDPipe()) conversationId: string,
    @Query() page: CursorPageDto,
  ) {
    return this.communications.messages(actor.user.id, conversationId, page);
  }

  @Post("conversations/:conversationId/messages")
  @ApiOperation({
    summary:
      "Gửi tin nhắn; retry cùng clientMessageId và nội dung không phát sự kiện trùng",
  })
  @ApiResponse({
    status: 409,
    description: "CONVERSATION_NOT_ACTIVE hoặc MESSAGE_ID_CONFLICT",
  })
  send(
    @CurrentUser() actor: AuthPrincipal,
    @Param("conversationId", new ParseUUIDPipe()) conversationId: string,
    @Body() input: SendMessageDto,
  ) {
    return this.communications.send(actor.user.id, conversationId, input);
  }

  @Post("conversations/:conversationId/read")
  @HttpCode(200)
  markRead(
    @CurrentUser() actor: AuthPrincipal,
    @Param("conversationId", new ParseUUIDPipe()) conversationId: string,
  ) {
    return this.communications.markRead(actor.user.id, conversationId);
  }

  @Post("conversations/:conversationId/appointments")
  @ApiOperation({ summary: "Tenant hoặc landlord tạo đề xuất lịch xem phòng" })
  @ApiResponse({
    status: 404,
    description: "Tin không còn nhận lịch xem hoặc phòng đã được thuê",
  })
  @ApiResponse({ status: 409, description: "Hội thoại đã đóng" })
  createAppointment(
    @CurrentUser() actor: AuthPrincipal,
    @Param("conversationId", new ParseUUIDPipe()) conversationId: string,
    @Body() input: CreateAppointmentDto,
  ) {
    return this.communications.createAppointment(
      actor.user.id,
      conversationId,
      input,
    );
  }

  @Get("appointments")
  appointments(
    @CurrentUser() actor: AuthPrincipal,
    @Query() page: CursorPageDto,
  ) {
    return this.communications.appointments(actor.user.id, page);
  }

  @Patch("appointments/:appointmentId")
  @ApiOperation({
    summary: "Xác nhận, đổi giờ, từ chối, hủy hoặc hoàn thành lịch",
  })
  @ApiResponse({
    status: 400,
    description: "SCHEDULE_IN_PAST: không xác nhận đề xuất đã qua giờ",
  })
  @ApiResponse({
    status: 409,
    description: "Version/trạng thái đã thay đổi; tải lại trước khi thao tác",
  })
  appointmentAction(
    @CurrentUser() actor: AuthPrincipal,
    @Param("appointmentId", new ParseUUIDPipe()) appointmentId: string,
    @Body() input: AppointmentActionDto,
  ) {
    return this.communications.act(actor.user.id, appointmentId, input);
  }

  @Get("admin/appointments")
  @UseGuards(RolesGuard)
  @Roles("ADMIN")
  @ApiOperation({
    summary:
      "Danh sách toàn bộ lịch hẹn xem phòng và thông tin chăm sóc cho Admin",
  })
  adminAppointments() {
    return this.communications.adminAppointments();
  }

  @Patch("admin/appointments/:appointmentId/care")
  @UseGuards(RolesGuard)
  @Roles("ADMIN")
  @ApiOperation({
    summary:
      "Ghi nhận kết quả thuê và lịch sử chăm sóc khách hàng sau buổi xem phòng",
  })
  adminUpdateCare(
    @CurrentUser() actor: AuthPrincipal,
    @Param("appointmentId", new ParseUUIDPipe()) appointmentId: string,
    @Body() input: AdminAppointmentCareDto,
  ) {
    return this.communications.adminUpdateCare(
      { id: actor.user.id, fullName: actor.user.fullName },
      appointmentId,
      input,
    );
  }
}
