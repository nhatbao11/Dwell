import { ApiProperty } from "@nestjs/swagger";

export class RegisteredUserDto {
  @ApiProperty({ example: "TEN001" }) id!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty({ format: "email" }) email!: string;
  @ApiProperty() phone!: string;
  @ApiProperty({ type: String, format: "date-time", nullable: true })
  emailVerifiedAt!: string | null;
  @ApiProperty({ type: String, format: "date-time", nullable: true })
  phoneVerifiedAt!: string | null;
  @ApiProperty({ format: "date-time" }) createdAt!: string;
  @ApiProperty({ type: [String], example: ["TENANT"] }) roles!: string[];
}

export class RegisterResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ type: RegisteredUserDto }) data!: RegisteredUserDto;
}
