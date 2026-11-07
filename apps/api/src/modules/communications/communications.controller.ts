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
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthPrincipal } from "../auth/auth.interface.js";
import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import {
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
  appointmentAction(
    @CurrentUser() actor: AuthPrincipal,
    @Param("appointmentId", new ParseUUIDPipe()) appointmentId: string,
    @Body() input: AppointmentActionDto,
  ) {
    return this.communications.act(actor.user.id, appointmentId, input);
  }
}
