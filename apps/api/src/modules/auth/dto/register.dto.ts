import { Transform } from "class-transformer";
import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsIn,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

/** Input contract only: does not create accounts or verify contact ownership. */
export class RegisterDto {
  @ApiProperty({ example: "Nguyễn Quốc Bảo", maxLength: 100 })
  @IsString()
  @Matches(/\S/u, { message: "fullName không được chỉ chứa khoảng trắng" })
  @MaxLength(100)
  fullName!: string;

  @ApiProperty({ example: "bao@example.com", format: "email", maxLength: 254 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: "email phải là địa chỉ email hợp lệ" })
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    example: "0912345678",
    pattern: "^0[0-9]{9}$",
    description:
      "Định dạng 10 chữ số bắt đầu bằng 0; chưa xác minh quyền sở hữu.",
  })
  @IsString()
  @Matches(/^0[0-9]{9}$/, {
    message: "phone phải có 10 chữ số và bắt đầu bằng 0",
  })
  phone!: string;

  // Keep passwords exactly as supplied: do not trim or silently truncate them.
  @ApiProperty({ minLength: 15, maxLength: 128, writeOnly: true })
  @IsString()
  @MinLength(15)
  @MaxLength(128)
  password!: string;

  // Public registration cannot grant privileged roles such as ADMIN.
  @ApiProperty({ enum: ["TENANT", "LANDLORD"], example: "TENANT" })
  @IsString()
  @IsIn(["TENANT", "LANDLORD"], {
    message: "initialRole chỉ được là TENANT hoặc LANDLORD",
  })
  initialRole!: string;
}
