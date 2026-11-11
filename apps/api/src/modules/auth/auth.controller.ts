import { PasswordResetService } from "./password-reset/password-reset.service.js";
import {
  ForgotPasswordDto,
  ResetPasswordDto,
  ForgotPasswordResponseDto,
  ResetPasswordResponseDto,
} from "./dto/password-reset.dto.js";
import { CurrentUser } from "./decorators/current-user.decorator.js";
import type { AuthPrincipal } from "./auth.interface.js";
import { JwtAuthGuard } from "./guards/jwt-auth.guard.js";
import { RolesGuard } from "./guards/roles.guard.js";
import { SessionsService } from "./sessions.service.js";
import { LoginDto } from "./dto/login.dto.js";
import { RefreshTokenDto } from "./dto/refresh-token.dto.js";
import {
  LoginResponseDto,
  RefreshResponseDto,
  LogoutResponseDto,
} from "./dto/token-response.dto.js";
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
  Body,
  Controller,
  Patch,
  Post,
  Get,
  HttpCode,
  Header,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { AuthService } from "./auth.service.js";
import { RegisterDto } from "./dto/register.dto.js";
import { RegisterResponseDto } from "./dto/register-response.dto.js";
import {
  ChangePasswordDto,
  ChangePasswordResponseDto,
  UpdateProfileDto,
} from "./dto/account-settings.dto.js";

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly resetPasswords: PasswordResetService,
    private readonly auth: AuthService,
    private readonly sessions: SessionsService,
  ) {}

  @Post("register")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: "Tạo tài khoản người thuê hoặc chủ trọ (chưa xác minh liên hệ)",
  })
  @ApiCreatedResponse({ type: RegisterResponseDto })
  @ApiBadRequestResponse({
    description: "Dữ liệu không hợp lệ hoặc có trường thừa.",
  })
  @ApiConflictResponse({
    description: "EMAIL_ALREADY_EXISTS: email đã được sử dụng.",
  })
  @ApiResponse({
    status: 429,
    description: "Quá nhiều yêu cầu đăng ký; thử lại sau.",
  })
  register(@Body() input: RegisterDto) {
    return this.auth.register(input);
  }

  @Post("login")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: "Đăng nhập bằng email và mật khẩu" })
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiUnauthorizedResponse({
    description: "Email/mật khẩu sai hoặc tài khoản bị vô hiệu hóa",
  })
  @ApiBadRequestResponse({ description: "Dữ liệu đăng nhập không hợp lệ" })
  @ApiResponse({ status: 429, description: "Quá nhiều yêu cầu đăng nhập" })
  login(@Body() input: LoginDto) {
    return this.sessions.login(input);
  }

  @Post("forgot-password")
  @HttpCode(202)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @ApiOperation({
    summary: "Yêu cầu link đặt lại mật khẩu cho email đã đăng ký",
  })
  @ApiResponse({ status: 202, type: ForgotPasswordResponseDto })
  @ApiBadRequestResponse({
    description: "Email không hợp lệ hoặc tài khoản không thể khôi phục",
  })
  @ApiNotFoundResponse({
    description: "EMAIL_NOT_FOUND: Email chưa được đăng ký",
  })
  @ApiResponse({ status: 429, description: "Quá nhiều yêu cầu" })
  @ApiResponse({
    status: 503,
    description: "Gửi mail chưa cấu hình hoặc hàng đợi không sẵn sàng",
  })
  forgotPassword(@Body() input: ForgotPasswordDto) {
    return this.resetPasswords.request(input.email);
  }

  @Post("reset-password")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary:
      "Đặt mật khẩu mới bằng token email; thu hồi toàn bộ phiên và token reset còn lại",
  })
  @ApiOkResponse({ type: ResetPasswordResponseDto })
  @ApiBadRequestResponse({
    description: "INVALID_RESET_TOKEN hoặc mật khẩu không hợp lệ",
  })
  @ApiResponse({ status: 429, description: "Quá nhiều yêu cầu" })
  resetPassword(@Body() input: ResetPasswordDto) {
    return this.resetPasswords.reset(input.token, input.password);
  }

  @Post("refresh")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: "Đổi refresh token lấy cặp token mới; token cũ chỉ dùng một lần",
  })
  @ApiOkResponse({ type: RefreshResponseDto })
  @ApiUnauthorizedResponse({
    description: "Refresh token sai, hết hạn, đã dùng hoặc phiên bị thu hồi",
  })
  @ApiBadRequestResponse({ description: "Body phải chứa refreshToken hợp lệ" })
  @ApiResponse({ status: 429, description: "Quá nhiều yêu cầu làm mới token" })
  refresh(@Body() input: RefreshTokenDto) {
    return this.sessions.refresh(input.refreshToken);
  }

  @Get("me")
  @Header("Cache-Control", "no-store")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Đọc tài khoản đang đăng nhập; vai trò lấy trực tiếp từ database",
  })
  @ApiOkResponse({ type: RegisterResponseDto })
  @ApiUnauthorizedResponse({
    description: "Access token hoặc phiên không hợp lệ",
  })
  me(@CurrentUser() principal: AuthPrincipal) {
    return principal.user;
  }

  @Patch("profile")
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Cập nhật họ tên và số điện thoại của tài khoản đang đăng nhập",
  })
  @ApiOkResponse({ type: RegisterResponseDto })
  @ApiBadRequestResponse({
    description: "Dữ liệu hồ sơ không hợp lệ",
  })
  @ApiUnauthorizedResponse({
    description: "Access token hoặc phiên không hợp lệ",
  })
  updateProfile(
    @CurrentUser() principal: AuthPrincipal,
    @Body() input: UpdateProfileDto,
  ) {
    return this.auth.updateProfile(principal.user.id, input);
  }

  @Post("change-password")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      "Đổi mật khẩu tài khoản đang đăng nhập; thu hồi các phiên đăng nhập trên thiết bị khác",
  })
  @ApiOkResponse({ type: ChangePasswordResponseDto })
  @ApiBadRequestResponse({
    description:
      "INVALID_CURRENT_PASSWORD, PASSWORD_UNCHANGED hoặc mật khẩu mới không hợp lệ",
  })
  @ApiUnauthorizedResponse({
    description: "Access token hoặc phiên không hợp lệ",
  })
  changePassword(
    @CurrentUser() principal: AuthPrincipal,
    @Body() input: ChangePasswordDto,
  ) {
    return this.auth.changePassword(principal, input);
  }

  @Post("websocket-ticket")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Cấp vé kết nối WebSocket dùng một phút" })
  websocketTicket(@CurrentUser() principal: AuthPrincipal) {
    return this.sessions.issueWebSocketTicket(principal);
  }

  @Post("logout")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Thu hồi phiên hiện tại trên thiết bị này" })
  @ApiOkResponse({ type: LogoutResponseDto })
  @ApiUnauthorizedResponse({
    description: "Access token hoặc phiên không hợp lệ",
  })
  logout(@CurrentUser() principal: AuthPrincipal) {
    return this.sessions.logout(principal);
  }
}
