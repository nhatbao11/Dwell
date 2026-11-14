import { Throttle } from "@nestjs/throttler";
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  ParseUUIDPipe,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiParam,
  ApiConflictResponse,
  ApiCreatedResponse,
} from "@nestjs/swagger";
import { AccessService } from "./access.service.js";
import {
  AccessQueryDto,
  AccountStatusDto,
  ChangeRoleDto,
  AccessUsersResponseDto,
  RoleChangeResponseDto,
  RoleAuditResponseDto,
  CreateCollaboratorDto,
  AccessUserDto,
} from "./dto/access.dto.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import type { AuthPrincipal } from "../auth/auth.interface.js";

@ApiTags("Access management")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Chưa đăng nhập hoặc phiên không hợp lệ",
})
@ApiForbiddenResponse({ description: "Chỉ Admin được quản lý quyền" })
@ApiBadRequestResponse({ description: "Dữ liệu không hợp lệ" })
@ApiNotFoundResponse({ description: "Không tìm thấy tài khoản" })
@ApiConflictResponse({
  description:
    "Tự thu hồi Admin, mất Admin cuối cùng hoặc cấp quyền cho tài khoản bị vô hiệu hóa",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
@Controller("admin/users")
export class AccessController {
  constructor(private readonly access: AccessService) {}

  @Post("collaborators")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary:
      "Admin tạo tài khoản CTV và cấp vai trò, có xác nhận mật khẩu và lịch sử",
  })
  @ApiCreatedResponse({
    description:
      "Tài khoản CTV đã tạo, không trả mật khẩu hoặc phiên đăng nhập",
    type: AccessUserDto,
  })
  createCollaborator(
    @CurrentUser() actor: AuthPrincipal,
    @Body() input: CreateCollaboratorDto,
  ) {
    return this.access.createCollaborator(actor.user.id, input);
  }

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Tìm tài khoản thật để quản lý quyền; có phân trang",
  })
  @ApiOkResponse({ type: AccessUsersResponseDto })
  list(@Query() query: AccessQueryDto) {
    return this.access.list(query);
  }

  @Get("summary")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Thống kê tài khoản, vai trò và xác minh liên hệ" })
  @ApiOkResponse({
    description:
      "Tổng, Tenant, Landlord, chưa xác minh đủ liên hệ, nhóm và trạng thái",
  })
  summary() {
    return this.access.summary();
  }

  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary:
      "Thông tin tài khoản, xác minh, ngày đăng nhập và số phiên còn hiệu lực",
  })
  @ApiOkResponse({
    description: "Thông tin an toàn, không gồm mật khẩu hoặc token",
  })
  detail(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.access.detail(id);
  }

  @Patch(":id/status")
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({
    summary: "Khóa/mở khóa tài khoản, có lý do; khóa sẽ thu hồi toàn bộ phiên",
  })
  @ApiOkResponse({ description: "Trạng thái tài khoản mới" })
  status(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() input: AccountStatusDto,
  ) {
    return this.access.status(
      actor.user.id,
      id,
      input.disabled,
      input.reason,
      input.currentPassword,
    );
  }

  @Post(":id/revoke-sessions")
  @HttpCode(200)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({
    summary: "Thu hồi tất cả phiên đăng nhập của tài khoản và ghi lịch sử",
  })
  @ApiOkResponse({ description: "Số phiên đã thu hồi" })
  revokeSessions(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() input: ChangeRoleDto,
  ) {
    return this.access.revokeSessions(
      actor.user.id,
      id,
      input.reason,
      input.currentPassword,
    );
  }

  @Put(":id/roles/:role")
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @ApiParam({ name: "role", enum: ["ADMIN", "COLLABORATOR"] })
  @ApiOperation({
    summary:
      "Thay thế vai trò bằng Admin/Cộng tác viên; thu hồi phiên và ghi lịch sử",
  })
  @ApiOkResponse({ type: RoleChangeResponseDto })
  grant(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("role") role: string,
    @Body() input: ChangeRoleDto,
  ) {
    return this.access.change(
      actor.user.id,
      id,
      role,
      true,
      input.reason,
      input.currentPassword,
      input.confirmEmail,
    );
  }

  @Delete(":id/roles/:role")
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @ApiParam({ name: "role", enum: ["ADMIN", "COLLABORATOR"] })
  @ApiOperation({
    summary:
      "Endpoint cũ: từ chối xóa vai trò cuối; dùng đổi vai trò hoặc khóa tài khoản",
  })
  @ApiOkResponse({ type: RoleChangeResponseDto })
  revoke(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("role") role: string,
    @Body() input: ChangeRoleDto,
  ) {
    return this.access.change(
      actor.user.id,
      id,
      role,
      false,
      input.reason,
      input.currentPassword,
      input.confirmEmail,
    );
  }

  @Get(":id/history")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary:
      "Lịch sử vai trò, khóa/mở khóa và thu hồi phiên; chỉ đọc, có phân trang",
  })
  @ApiOkResponse({ type: RoleAuditResponseDto })
  history(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() query: AccessQueryDto,
  ) {
    return this.access.history(id, query);
  }
}
