import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { OtpType } from '@prisma/client';

const OTP_TTL_MINUTES = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;

interface GenerateParams {
  destination: string;
  type: OtpType;
  userId?: string;
}

interface VerifyParams {
  destination: string;
  type: OtpType;
  code: string;
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(private readonly prisma: PrismaService) {}

  private generateCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async generateAndStore(params: GenerateParams): Promise<string> {
    // Resend cooldown: check the most recent unexpired/unused OTP of same type+destination
    const recent = await this.prisma.otp.findFirst({
      where: { destination: params.destination, type: params.type },
      orderBy: { createdAt: 'desc' },
    });

    if (recent) {
      const secondsSinceCreated = (Date.now() - recent.createdAt.getTime()) / 1000;
      if (secondsSinceCreated < OTP_RESEND_COOLDOWN_SECONDS) {
        throw new BadRequestException(
          `Please wait ${Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - secondsSinceCreated)}s before requesting a new code`,
        );
      }
    }

    const code = this.generateCode();
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await this.prisma.otp.create({
      data: {
        destination: params.destination,
        type: params.type,
        userId: params.userId,
        codeHash,
        expiresAt,
        maxAttempts: OTP_MAX_ATTEMPTS,
      },
    });

    this.logger.log(`OTP generated for ${params.destination} (${params.type})`);
    return code;
  }

  async verify(params: VerifyParams): Promise<boolean> {
    const otp = await this.prisma.otp.findFirst({
      where: {
        destination: params.destination,
        type: params.type,
        usedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new UnauthorizedException('No active OTP found, please request a new code');
    }

    if (otp.expiresAt < new Date()) {
      throw new UnauthorizedException('OTP has expired, please request a new code');
    }

    if (otp.attempts >= otp.maxAttempts) {
      throw new UnauthorizedException('Maximum verification attempts exceeded');
    }

    const matches = await bcrypt.compare(params.code, otp.codeHash);

    if (!matches) {
      await this.prisma.otp.update({
        where: { id: otp.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('Invalid OTP code');
    }

    await this.prisma.otp.update({
      where: { id: otp.id },
      data: { usedAt: new Date() },
    });

    return true;
  }
}
