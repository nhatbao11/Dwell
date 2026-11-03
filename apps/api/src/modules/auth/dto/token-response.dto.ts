import { ApiProperty } from "@nestjs/swagger";
import { RegisteredUserDto } from "./register-response.dto.js";

export class TokenPairDto {
  @ApiProperty() accessToken!: string;
  @ApiProperty() refreshToken!: string;
  @ApiProperty({ example: "Bearer" }) tokenType!: string;
  @ApiProperty({
    example: 900,
    description: "Thời hạn access token, tính bằng giây",
  })
  expiresIn!: number;
  @ApiProperty({
    format: "date-time",
    description: "Hạn cố định của phiên; refresh không kéo dài hạn này",
  })
  refreshExpiresAt!: string;
}
export class LoginResultDto extends TokenPairDto {
  @ApiProperty({ type: RegisteredUserDto }) user!: RegisteredUserDto;
}
export class LoginResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ type: LoginResultDto }) data!: LoginResultDto;
}
export class RefreshResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ type: TokenPairDto }) data!: TokenPairDto;
}
export class LogoutResultDto {
  @ApiProperty({ example: true }) loggedOut!: boolean;
}
export class LogoutResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ type: LogoutResultDto }) data!: LogoutResultDto;
}
