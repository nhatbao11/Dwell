import { AdministrativeUnitsService } from "./administrative-units.service.js";
import { GeocodingService } from "./geocoding.service.js";
import { PublicListingsService } from "./public-listings.service.js";
import { ParseListingIdPipe } from "../../common/listing-id.js";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  HttpCode,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import type { AuthPrincipal } from "../auth/auth.interface.js";
import { ListingsService } from "./listings.service.js";
import { MediaService } from "./media.service.js";
import { SubmissionsService } from "./submissions.service.js";
import {
  LocationQueryDto,
  ReverseLocationQueryDto,
  AddressLocationQueryDto,
  AdministrativeUnitsQueryDto,
  MediaBatchDto,
  DecisionDto,
  ModerationQueryDto,
  ListingWriteDto,
  PageDto,
  PublicQueryDto,
  WorkplaceLocationQueryDto,
  PublicationDto,
  UploadDto,
  VersionDto,
  PrepareSubmissionDto,
} from "./listings.dto.js";

@ApiTags("Landlord listings")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("LANDLORD")
@Controller("landlord/listings")
export class ListingsController {
  constructor(
    private readonly listings: ListingsService,
    private readonly submissions: SubmissionsService,
    private readonly geocoding: GeocodingService,
    private readonly administrativeUnits: AdministrativeUnitsService,
  ) {}
  @Get("administrative-units")
  @ApiOperation({
    summary: "34 tỉnh/thành mới hoặc phường/xã trực thuộc tỉnh; tối đa 168 mục",
  })
  @ApiResponse({
    status: 200,
    description:
      "Danh mục hành chính hai cấp, mã và tâm bản đồ (không phải ghim đã chọn)",
  })
  administrative(@Query() query: AdministrativeUnitsQueryDto) {
    return this.administrativeUnits.list(query.provinceCode);
  }
  @Get("location")
  @Header("Cache-Control", "private, no-store")
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: "Gợi ý địa chỉ/tọa độ và kiểm tra ghim thuộc khu vực đã chọn",
  })
  @ApiResponse({
    status: 200,
    description:
      "Tọa độ, khu vực và gợi ý địa chỉ (address/street/area); area không xác minh số nhà/tên đường",
  })
  location(@Query() query: LocationQueryDto) {
    return this.geocoding.resolve(query);
  }
  @Post("submissions")
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary:
      "Kiểm tra vị trí, lưu snapshot và cấp URL upload theo lô; requestId chống gửi trùng",
    description:
      "media nhận tệp READY hoặc tệp staging còn hạn thuộc tài khoản đã tải trước. Complete vẫn kiểm tra nguồn trên R2 trước khi tiếp nhận; prepare chưa gửi admin.",
  })
  @ApiResponse({
    status: 200,
    description: "Bài đã lưu ở trạng thái đang upload; chưa gửi admin",
  })
  prepare(
    @CurrentUser() actor: AuthPrincipal,
    @Body() input: PrepareSubmissionDto,
  ) {
    return this.submissions.prepare(actor.user.id, input);
  }
  @Post("submissions/:id/complete")
  @HttpCode(202)
  @ApiOperation({
    summary:
      "Xác nhận đủ nguồn trên R2, ghi ý định xử lý bền vững và trả ngay, không chờ FFmpeg",
  })
  @ApiResponse({
    status: 202,
    description:
      "Đã nhận tin; worker chuyển sang chờ duyệt khi tất cả media hợp lệ",
  })
  completeSubmission(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.submissions.complete(actor.user.id, id);
  }
  @Get("summary")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Số lượt miễn phí thực tế của tài khoản" })
  @ApiResponse({ status: 200, description: "Tổng lượt, đã sử dụng và còn lại" })
  summary(@CurrentUser() actor: AuthPrincipal) {
    return this.listings.summary(actor.user.id);
  }
  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Danh sách tin của chủ trọ, phân trang" })
  @ApiResponse({ status: 200, description: "Danh sách tin và meta phân trang" })
  list(@CurrentUser() actor: AuthPrincipal, @Query() page: PageDto) {
    return this.listings.list(actor.user.id, page);
  }
  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Bản nháp và trạng thái tin thuộc sở hữu" })
  @ApiResponse({ status: 200, description: "Chi tiết tin, media và version" })
  detail(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseListingIdPipe()) id: string,
  ) {
    return this.listings.detail(actor.user.id, id);
  }
  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: "Tạo bản nháp theo form đăng tin" })
  @ApiResponse({ status: 201, description: "Bản nháp đã lưu" })
  create(@CurrentUser() actor: AuthPrincipal, @Body() input: ListingWriteDto) {
    return this.listings.create(actor.user.id, input);
  }
  @Patch(":id")
  @ApiOperation({ summary: "Lưu nháp, kiểm tra version để chống ghi đè" })
  @ApiResponse({
    status: 200,
    description: "Bản nháp với version mới; 409 nếu tranh chấp",
  })
  update(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseListingIdPipe()) id: string,
    @Body() input: ListingWriteDto,
  ) {
    return this.listings.update(actor.user.id, id, input);
  }
  @Post(":id/submit")
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: "Gửi snapshot bất biến để kiểm duyệt" })
  @ApiResponse({ status: 200, description: "Tin chờ duyệt" })
  submit(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseListingIdPipe()) id: string,
    @Body() input: VersionDto,
  ) {
    return this.listings.submit(actor.user.id, id, input.version);
  }
  @Post(":id/publish")
  @HttpCode(200)
  @ApiOperation({
    summary:
      "Công khai/cập nhật bản đã duyệt; renew=true để gia hạn sau hết hạn",
  })
  @ApiResponse({ status: 200, description: "Tin công khai hoặc lỗi hết lượt" })
  publish(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseListingIdPipe()) id: string,
    @Body() input: PublicationDto,
  ) {
    return this.listings.publish(actor.user.id, id, input.version, input.renew);
  }
  @Post(":id/:action")
  @HttpCode(200)
  @ApiOperation({ summary: "Ẩn, hiện lại, nhân bản hoặc lưu trữ tin" })
  @ApiResponse({ status: 200, description: "Kết quả thao tác" })
  action(
    @CurrentUser() actor: AuthPrincipal,
    @Param("id", new ParseListingIdPipe()) id: string,
    @Param("action") action: string,
    @Body() input: VersionDto,
  ) {
    if (!["archive", "hide", "resume", "copy"].includes(action))
      throw new BadRequestException("Unsupported listing action");
    return this.listings.action(
      actor.user.id,
      id,
      input.version,
      action as "archive" | "hide" | "resume" | "copy",
    );
  }
}
@ApiTags("Landlord media")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("LANDLORD")
@Controller("landlord/media")
export class MediaController {
  constructor(private readonly media: MediaService) {}
  @Post()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: "Tái sử dụng tệp hoặc cấp URL upload R2 trong 5 phút",
    description:
      "Có thể dùng để tải trước trong lúc điền form. File staging chưa gắn tin hết hạn sau 1 giờ. Chỉ cấp URL không tạo tin và không đưa vào queue; wizard gọi listings/submissions rồi complete khi người dùng gửi duyệt.",
  })
  @ApiResponse({
    status: 201,
    description: "Asset ID, URL upload hoặc asset đã có",
  })
  create(@CurrentUser() a: AuthPrincipal, @Body() b: UploadDto) {
    return this.media.create(a.user.id, b);
  }
  @Post(":id/complete")
  @HttpCode(202)
  @ApiOperation({
    summary: "Đưa media vào queue xác thực; gọi lại không tạo job trùng",
  })
  @ApiResponse({
    status: 202,
    description: "Đã tiếp nhận; worker xác thực bất đồng bộ",
  })
  complete(
    @CurrentUser() a: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.media.complete(a.user.id, id);
  }
  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Đọc trạng thái tối đa 10 tệp trong một lần" })
  @ApiResponse({
    status: 200,
    description: "Metadata media thuộc tài khoản hiện tại",
  })
  batch(@CurrentUser() actor: AuthPrincipal, @Query() query: MediaBatchDto) {
    return this.media.batch(actor.user.id, [...new Set(query.ids.split(","))]);
  }
  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Đọc trạng thái từ DB, không HEAD/GET R2 để kiểm tra",
  })
  @ApiResponse({
    status: 200,
    description: "Metadata và URL preview khi READY",
  })
  get(
    @CurrentUser() a: AuthPrincipal,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.media.get(a.user.id, id);
  }
}
@ApiTags("Listing moderation")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
@Controller("admin/listings")
export class ModerationController {
  constructor(private readonly listings: ListingsService) {}
  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Hàng đợi duyệt tin, có phân trang" })
  @ApiResponse({ status: 200, description: "Phiên bản chờ duyệt" })
  queue(@Query() p: ModerationQueryDto) {
    return this.listings.queue(p);
  }
  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Snapshot và media thật của bản gửi duyệt" })
  @ApiResponse({
    status: 200,
    description: "Snapshot không phụ thuộc bản nháp hiện tại",
  })
  review(@Param("id", new ParseListingIdPipe()) id: string) {
    return this.listings.review(id);
  }
  @Post(":id/decision")
  @HttpCode(200)
  @ApiOperation({
    summary: "Ghi quyết định kiểm duyệt; phê duyệt sẽ công khai tin ngay",
  })
  @ApiResponse({
    status: 200,
    description:
      "Phê duyệt và công khai trong cùng giao dịch; 409 nếu revision đã xử lý hoặc hết lượt đăng",
  })
  decide(
    @CurrentUser() a: AuthPrincipal,
    @Param("id", new ParseListingIdPipe()) id: string,
    @Body() b: DecisionDto,
  ) {
    return this.listings.decide(a.user.id, id, b);
  }
}

@ApiTags("Public rentals")
@Controller("rentals")
export class PublicListingsController {
  constructor(
    private readonly rentals: PublicListingsService,
    private readonly administrativeUnits: AdministrativeUnitsService,
    private readonly geocoding: GeocodingService,
  ) {}
  @Get("address-location")
  @Header("Cache-Control", "private, no-store")
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: "Tìm tọa độ địa chỉ trong tỉnh và phường đã chọn" })
  addressLocation(@Query() query: AddressLocationQueryDto) {
    return this.geocoding.resolve({ ...query, mode: "forward" });
  }
  @Get("reverse-location")
  @Header("Cache-Control", "private, no-store")
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: "Xác định tỉnh/thành và phường/xã từ tọa độ GPS" })
  @ApiResponse({
    status: 200,
    description: "Đơn vị hành chính chứa điểm theo ranh giới hai cấp",
  })
  reverseLocation(@Query() query: ReverseLocationQueryDto) {
    return this.administrativeUnits.at(query.latitude, query.longitude);
  }
  @Get("workplace-locations")
  @Header("Cache-Control", "public, max-age=300")
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: "Tìm tọa độ công ty, tòa nhà hoặc địa chỉ tại Việt Nam",
  })
  @ApiResponse({
    status: 200,
    description: "Tối đa 8 vị trí để tìm phòng theo bán kính",
  })
  workplaceLocations(@Query() query: WorkplaceLocationQueryDto) {
    return this.geocoding.searchWorkplaces(query.q);
  }
  @Get("administrative-units")
  @Header("Cache-Control", "public, max-age=3600")
  @ApiOperation({
    summary: "34 tỉnh/thành mới hoặc phường/xã trực thuộc tỉnh",
  })
  @ApiResponse({
    status: 200,
    description: "Danh mục hành chính hai cấp",
  })
  administrative(@Query() query: AdministrativeUnitsQueryDto) {
    return this.administrativeUnits.list(query.provinceCode);
  }
  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Tìm tin đã duyệt và công khai, có phân trang/bán kính",
  })
  @ApiResponse({ status: 200, description: "Summary list và meta" })
  list(@Query() q: PublicQueryDto) {
    return this.rentals.list(q);
  }
  @Get("areas")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Số tin công khai theo khu vực" })
  @ApiResponse({ status: 200, description: "Các khu vực có tin" })
  areas() {
    return this.rentals.areas();
  }
  @Get("facets")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Số tin theo loại hình và bộ lọc hiện tại" })
  @ApiResponse({ status: 200, description: "Số lượng theo loại hình" })
  facets(@Query() q: PublicQueryDto) {
    return this.rentals.facets(q);
  }
  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary:
      "Chi tiết tin công khai gồm địa chỉ do chủ tin nhập; liên hệ được che",
  })
  @ApiResponse({
    status: 200,
    description: "Chi tiết tin; 404 nếu đã ẩn/hết hạn",
  })
  detail(@Param("id", new ParseListingIdPipe()) id: string) {
    return this.rentals.detail(id);
  }
}
