import { Injectable, Logger } from '@nestjs/common';
import { Action, Command, Ctx, On, Start, Update } from 'nestjs-telegraf';
import { Context, Markup } from 'telegraf';
import { PrismaService } from '../prisma/prisma.service';
import { OtpService } from '../otp/otp.service';
import { OtpType } from '@prisma/client';

interface SessionState {
  step?: 'awaiting_email' | 'awaiting_otp';
  email?: string;
}

const sessions = new Map<number, SessionState>();

@Update()
@Injectable()
export class TelegramUpdate {
  private readonly logger = new Logger(TelegramUpdate.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly otpService: OtpService,
  ) {}

  private mainMenu() {
    return Markup.keyboard([
      ['👤 Profil', '👥 Guruhlarim'],
      ['💳 To\'lovlar', '📊 Davomat'],
      ['🔔 Bildirishnomalar'],
    ]).resize();
  }

  @Start()
  async onStart(@Ctx() ctx: Context) {
    const telegramId = String(ctx.from?.id);
    const account = await this.prisma.telegramAccount.findUnique({ where: { telegramId } });

    if (account?.isVerified) {
      await ctx.reply(
        `Xush kelibsiz, ${account.firstName ?? ''}! Education CRM botiga xush kelibsiz.`,
        this.mainMenu(),
      );
      return;
    }

    await ctx.reply(
      "Salom! Education CRM botiga xush kelibsiz.\n\nHisobingizni bog'lash uchun CRM tizimida ro'yxatdan o'tgan email manzilingizni yuboring.",
    );
    sessions.set(ctx.from!.id, { step: 'awaiting_email' });
  }

  @Command('help')
  async onHelp(@Ctx() ctx: Context) {
    await ctx.reply(
      [
        'Mavjud komandalar:',
        '/start — Botni ishga tushirish / akkauntni bog\'lash',
        '/profile — Profil ma\'lumotlarini ko\'rish',
        '/help — Yordam',
      ].join('\n'),
    );
  }

  @Command('profile')
  async onProfile(@Ctx() ctx: Context) {
    await this.showProfile(ctx);
  }

  @On('text')
  async onText(@Ctx() ctx: Context) {
    const chatId = ctx.from!.id;
    const session = sessions.get(chatId);
    const text = (ctx.message as any)?.text?.trim();

    if (!text) return;

    if (session?.step === 'awaiting_email') {
      const user = await this.prisma.user.findFirst({ where: { email: text, deletedAt: null } });
      if (!user) {
        await ctx.reply('Bunday email topilmadi. Qaytadan urinib ko\'ring yoki /start bosing.');
        return;
      }
      const code = await this.otpService.generateAndStore({
        destination: text,
        type: OtpType.TELEGRAM_LINK,
        userId: user.id,
      });
      this.logger.log(`Telegram-link OTP for ${text}: ${code}`); // dev visibility; real delivery via email
      await ctx.reply('Emailingizga tasdiqlash kodi yuborildi. Kodni shu yerga yuboring.');
      sessions.set(chatId, { step: 'awaiting_otp', email: text });
      return;
    }

    if (session?.step === 'awaiting_otp' && session.email) {
      try {
        await this.otpService.verify({
          destination: session.email,
          type: OtpType.TELEGRAM_LINK,
          code: text,
        });
        const user = await this.prisma.user.findFirstOrThrow({
          where: { email: session.email, deletedAt: null },
        });
        await this.prisma.telegramAccount.upsert({
          where: { userId: user.id },
          update: {
            telegramId: String(chatId),
            username: ctx.from?.username,
            firstName: ctx.from?.first_name,
            lastName: ctx.from?.last_name,
            isVerified: true,
          },
          create: {
            userId: user.id,
            telegramId: String(chatId),
            username: ctx.from?.username,
            firstName: ctx.from?.first_name,
            lastName: ctx.from?.last_name,
            isVerified: true,
          },
        });
        sessions.delete(chatId);
        await ctx.reply('✅ Hisobingiz muvaffaqiyatli bog\'landi!', this.mainMenu());
      } catch (err: any) {
        await ctx.reply(`❌ ${err.message ?? 'Xatolik yuz berdi'}. Qaytadan urinib ko\'ring.`);
      }
      return;
    }

    switch (text) {
      case '👤 Profil':
        return this.showProfile(ctx);
      case '👥 Guruhlarim':
        return this.showGroups(ctx);
      case '💳 To\'lovlar':
        return this.showPayments(ctx);
      case '📊 Davomat':
        return this.showAttendance(ctx);
      case '🔔 Bildirishnomalar':
        return this.showNotifications(ctx);
      default:
        return;
    }
  }

  private async getLinkedUser(ctx: Context) {
    const telegramId = String(ctx.from?.id);
    const account = await this.prisma.telegramAccount.findUnique({
      where: { telegramId },
      include: { user: true },
    });
    if (!account?.isVerified) {
      await ctx.reply("Hisobingiz bog'lanmagan. /start buyrug'ini yuboring.");
      return null;
    }
    return account.user;
  }

  private async showProfile(ctx: Context) {
    const user = await this.getLinkedUser(ctx);
    if (!user) return;
    await ctx.reply(
      [
        `👤 Ism: ${user.fullName}`,
        `📧 Email: ${user.email}`,
        `📱 Telefon: ${user.phone ?? '—'}`,
        `🎓 Rol: ${user.role}`,
      ].join('\n'),
    );
  }

  private async showGroups(ctx: Context) {
    const user = await this.getLinkedUser(ctx);
    if (!user) return;
    // Students aren't linked to Users directly in this schema; this surfaces
    // group info for staff accounts. Student-facing linking can be extended
    // via a Student.userId relation if self-service portals are required later.
    await ctx.reply('Guruhlar bo\'yicha ma\'lumot uchun CRM administratoriga murojaat qiling.');
  }

  private async showPayments(ctx: Context) {
    const user = await this.getLinkedUser(ctx);
    if (!user) return;
    await ctx.reply('To\'lovlar tarixini ko\'rish uchun CRM panelidan foydalaning.');
  }

  private async showAttendance(ctx: Context) {
    const user = await this.getLinkedUser(ctx);
    if (!user) return;
    await ctx.reply('Davomat ma\'lumotlari uchun CRM panelidan foydalaning.');
  }

  private async showNotifications(ctx: Context) {
    const user = await this.getLinkedUser(ctx);
    if (!user) return;
    const notifications = await this.prisma.notification.findMany({
      where: { userId: user.id, isRead: false },
      take: 5,
      orderBy: { createdAt: 'desc' },
    });
    if (notifications.length === 0) {
      await ctx.reply('Yangi bildirishnomalar yo\'q.');
      return;
    }
    const lines = notifications.map((n) => `🔔 ${n.title}\n${n.message}`);
    await ctx.reply(lines.join('\n\n'));
  }

  @Action(/mark_read:(.+)/)
  async onMarkRead(@Ctx() ctx: Context) {
    const match = (ctx as any).match;
    const notificationId = match?.[1];
    if (notificationId) {
      await this.prisma.notification
        .update({ where: { id: notificationId }, data: { isRead: true } })
        .catch(() => undefined);
    }
    await ctx.answerCbQuery('Bildirishnoma o\'qilgan deb belgilandi');
  }
}
