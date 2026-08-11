import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { OtpService } from './otp.service';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { Public } from '../common/decorators/public.decorator';
import { EmailService } from '../email/email.service';
import { OtpType } from '@prisma/client';

@ApiTags('OTP')
@Controller('otp')
export class OtpController {
  constructor(
    private readonly otpService: OtpService,
    private readonly emailService: EmailService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post('send')
  @ApiOperation({ summary: 'Send a 6-digit OTP code to the destination (email/phone/telegram)' })
  async send(@Body() dto: SendOtpDto) {
    const code = await this.otpService.generateAndStore({
      destination: dto.destination,
      type: dto.type,
    });

    // For destinations that look like emails, deliver via SMTP.
    // Phone/Telegram delivery is handled by the Telegram module / SMS provider integration.
    if (dto.destination.includes('@')) {
      await this.emailService.sendOtpEmail(dto.destination, code, this.labelFor(dto.type));
    }

    return { sent: true, expiresInMinutes: 5 };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('verify')
  @ApiOperation({ summary: 'Verify a previously sent OTP code' })
  async verify(@Body() dto: VerifyOtpDto) {
    const verified = await this.otpService.verify(dto);
    return { verified };
  }

  private labelFor(type: OtpType) {
    switch (type) {
      case OtpType.REGISTRATION:
        return 'Account Verification';
      case OtpType.PASSWORD_RESET:
        return 'Password Reset';
      case OtpType.TELEGRAM_LINK:
        return 'Telegram Linking';
      case OtpType.LOGIN_VERIFICATION:
        return 'Login Verification';
      default:
        return 'Verification Code';
    }
  }
}
