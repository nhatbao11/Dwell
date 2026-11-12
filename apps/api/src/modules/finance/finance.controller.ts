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
import { UserRole } from "@dwell/types";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import {
  CreateFinanceSessionDto,
  ReconcileFinanceSessionDto,
  RecordUserSearchDto,
} from "./finance.dto.js";
import { FinanceService } from "./finance.service.js";

@ApiTags("Admin finance & user behavior")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller("admin/finance")
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary:
      "Danh sách gói tài chính, phiên thanh toán/đối soát và nhật ký hành vi tìm kiếm người dùng",
  })
  @ApiResponse({ status: 200, description: "Dữ liệu tài chính & hành vi thật" })
  list() {
    return this.finance.list();
  }

  @Post("sessions")
  @HttpCode(200)
  @ApiOperation({
    summary: "Ghi nhận giao dịch / đơn hàng mới vào hệ thống tài chính",
  })
  @ApiResponse({ status: 200, description: "Đã tạo phiên giao dịch" })
  createSession(@Body() dto: CreateFinanceSessionDto) {
    return this.finance.createSession(dto);
  }

  @Patch("sessions/:sid")
  @ApiOperation({
    summary: "Cập nhật đối soát, xác minh tiền hoặc trạng thái giao dịch",
  })
  @ApiResponse({ status: 200, description: "Đã cập nhật đối soát" })
  reconcileSession(
    @Param("sid") sid: string,
    @Body() dto: ReconcileFinanceSessionDto,
  ) {
    return this.finance.reconcileSession(sid, dto);
  }

  @Post("search-logs")
  @HttpCode(200)
  @ApiOperation({
    summary: "Ghi nhận hành vi tìm kiếm của người dùng",
  })
  @ApiResponse({ status: 200, description: "Đã lưu nhật ký tìm kiếm" })
  logSearch(@Body() dto: RecordUserSearchDto) {
    return this.finance.logSearch(dto);
  }
}

@ApiTags("Public behavior tracking")
@Controller("track")
export class PublicTrackingController {
  constructor(private readonly finance: FinanceService) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary:
      "Ghi nhận hành vi thao tác Web của cả Khách chưa đăng nhập, Người thuê và Chủ trọ",
  })
  @ApiResponse({ status: 200, description: "Đã lưu sự kiện hành vi" })
  track(@Body() dto: RecordUserSearchDto) {
    return this.finance.logSearch(dto);
  }
}
