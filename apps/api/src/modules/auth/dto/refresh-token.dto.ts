import { ApiProperty } from "@nestjs/swagger";
import { IsJWT, IsString, MaxLength } from "class-validator";

export class RefreshTokenDto {
  @ApiProperty({
    description: "Refresh JWT trả về khi đăng nhập hoặc làm mới phiên",
    writeOnly: true,
  })
  @IsString()
  @IsJWT()
  @MaxLength(2048)
  refreshToken!: string;
}
