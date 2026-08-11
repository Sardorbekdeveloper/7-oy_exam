import { Module } from '@nestjs/common';
import { TelegrafModule } from 'nestjs-telegraf';
import { TelegramUpdate } from './telegram.update';
import { OtpModule } from '../otp/otp.module';

@Module({
  imports: [
    TelegrafModule.forRootAsync({
      useFactory: () => ({
        token: process.env.TELEGRAM_BOT_TOKEN ?? '',
        launchOptions: process.env.TELEGRAM_BOT_TOKEN ? {} : false,
      }),
    }),
    OtpModule,
  ],
  providers: [TelegramUpdate],
})
export class TelegramModule {}
