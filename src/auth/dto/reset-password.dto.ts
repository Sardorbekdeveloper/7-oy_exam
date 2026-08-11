import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty({ description: '6 digit OTP code sent to email' })
  @IsString()
  otpCode: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  newPassword: string;
}
