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
import type { AuthPrincipal } from "../auth/auth.interface.js";
import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import {
  GrantServiceSubscriptionDto,
  SaveServicePackageDto,
  UpdateServicePackageStatusDto,
} from "./services.dto.js";
import { ServicesService } from "./services.service.js";

@ApiTags("Admin Services")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
@Controller("admin/services")
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({
    summary: "Danh sách gói dịch vụ, đăng ký hiệu lực và lịch sử thao tác",
  })
  @ApiResponse({ status: 200, description: "Dữ liệu quản trị dịch vụ" })
  list() {
    return this.services.list();
  }

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: "Tạo mới hoặc cập nhật gói dịch vụ" })
  @ApiResponse({ status: 200, description: "Đã lưu gói dịch vụ" })
  save(
    @CurrentUser() actor: AuthPrincipal,
    @Body() body: SaveServicePackageDto,
  ) {
    return this.services.savePackage(actor, body);
  }

  @Patch(":id/status")
  @HttpCode(200)
  @ApiOperation({ summary: "Đổi trạng thái cung cấp của gói dịch vụ" })
  @ApiResponse({ status: 200, description: "Đã cập nhật trạng thái gói" })
  updateStatus(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id") id: string,
    @Body() body: UpdateServicePackageStatusDto,
  ) {
    return this.services.updateStatus(actor, id, body);
  }

  @Post("subscriptions")
  @HttpCode(201)
  @ApiOperation({
    summary: "Cấp gói dịch vụ / cộng lượt đăng tin trực tiếp cho tài khoản",
  })
  @ApiResponse({ status: 201, description: "Đã cấp gói dịch vụ thành công" })
  grantSubscription(
    @CurrentUser() actor: AuthPrincipal,
    @Body() body: GrantServiceSubscriptionDto,
  ) {
    return this.services.grantSubscription(actor, body);
  }
}
