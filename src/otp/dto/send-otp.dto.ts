import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString } from 'class-validator';
import { OtpType } from '@prisma/client';

export class SendOtpDto {
  @ApiProperty({ description: 'Email, phone or telegram id the OTP is sent to' })
  @IsString()
  destination: string;

  @ApiProperty({ enum: OtpType })
  @IsEnum(OtpType)
  type: OtpType;
}
