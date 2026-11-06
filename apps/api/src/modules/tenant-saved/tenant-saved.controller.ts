import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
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
  CreateSavedSearchDto,
  TenantSavedPageDto,
  UpdateSavedSearchDto,
} from "./tenant-saved.dto.js";
import { TenantSavedService } from "./tenant-saved.service.js";

@ApiTags("Tenant saved items")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("TENANT")
@Controller("tenant/saved")
export class TenantSavedController {
  constructor(private readonly saved: TenantSavedService) {}

  @Get("listings")
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Danh sách tin người thuê đã lưu" })
  @ApiResponse({ status: 200, description: "Tin còn công khai, có phân trang" })
  listings(
    @CurrentUser() actor: AuthPrincipal,
    @Query() page: TenantSavedPageDto,
  ) {
    return this.saved.listings(actor.user.id, page);
  }

  @Put("listings/:listingId")
  @HttpCode(200)
  @ApiOperation({ summary: "Lưu tin; gọi lặp lại không tạo bản ghi trùng" })
  saveListing(
    @CurrentUser() actor: AuthPrincipal,
    @Param("listingId", new ParseUUIDPipe()) listingId: string,
  ) {
    return this.saved.saveListing(actor.user.id, listingId);
  }

  @Delete("listings/:listingId")
  @HttpCode(200)
  @ApiOperation({ summary: "Bỏ lưu tin" })
  removeListing(
    @CurrentUser() actor: AuthPrincipal,
    @Param("listingId", new ParseUUIDPipe()) listingId: string,
  ) {
    return this.saved.removeListing(actor.user.id, listingId);
  }

  @Get("searches")
  @Header("Cache-Control", "private, no-store")
  @ApiOperation({ summary: "Danh sách bộ lọc tìm kiếm đã lưu" })
  searches(
    @CurrentUser() actor: AuthPrincipal,
    @Query() page: TenantSavedPageDto,
  ) {
    return this.saved.searches(actor.user.id, page);
  }

  @Post("searches")
  @ApiOperation({ summary: "Lưu bộ lọc tìm kiếm; URL trùng được cập nhật" })
  saveSearch(
    @CurrentUser() actor: AuthPrincipal,
    @Body() input: CreateSavedSearchDto,
  ) {
    return this.saved.saveSearch(actor.user.id, input);
  }

  @Patch("searches/:id")
  @ApiOperation({ summary: "Bật hoặc tắt thông báo cho tìm kiếm đã lưu" })
  updateSearch(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() input: UpdateSavedSearchDto,
  ) {
    return this.saved.updateSearch(actor.user.id, id, input);
  }

  @Delete("searches/:id")
  @HttpCode(200)
  @ApiOperation({ summary: "Xóa tìm kiếm đã lưu" })
  removeSearch(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.saved.removeSearch(actor.user.id, id);
  }
}
