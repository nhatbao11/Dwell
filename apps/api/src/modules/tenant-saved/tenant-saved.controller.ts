import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ParseListingIdPipe } from "../../common/listing-id.js";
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
import { TenantSavedPageDto } from "./tenant-saved.dto.js";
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
    @Param("listingId", new ParseListingIdPipe()) listingId: string,
  ) {
    return this.saved.saveListing(actor.user.id, listingId);
  }

  @Delete("listings/:listingId")
  @HttpCode(200)
  @ApiOperation({ summary: "Bỏ lưu tin" })
  removeListing(
    @CurrentUser() actor: AuthPrincipal,
    @Param("listingId", new ParseListingIdPipe()) listingId: string,
  ) {
    return this.saved.removeListing(actor.user.id, listingId);
  }
}
