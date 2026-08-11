import { INestApplication, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient, Prisma } from '@prisma/client';

/**
 * Models that support soft delete (have a `deletedAt` column).
 * Any find* query against these models automatically excludes
 * soft-deleted rows unless the caller explicitly passes
 * `withDeleted: true` in a raw query (handled at service level).
 */
const SOFT_DELETE_MODELS = ['Student', 'Teacher', 'Group', 'Direction'];

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'warn' },
      ],
    });
  }

  async onModuleInit() {
    // Soft delete middleware: convert delete -> update(deletedAt), and
    // filter out deletedAt != null for find queries automatically.
    this.$use(async (params: Prisma.MiddlewareParams, next) => {
      if (SOFT_DELETE_MODELS.includes(params.model as string)) {
        if (params.action === 'delete') {
          params.action = 'update';
          params.args.data = { deletedAt: new Date() };
        }
        if (params.action === 'deleteMany') {
          params.action = 'updateMany';
          if (params.args.data !== undefined) {
            params.args.data.deletedAt = new Date();
          } else {
            params.args.data = { deletedAt: new Date() };
          }
        }
        if (
          (params.action === 'findUnique' || params.action === 'findFirst') &&
          !params.args?.includeDeleted
        ) {
          params.action = 'findFirst';
          params.args.where = { ...params.args.where, deletedAt: null };
        }
        if (params.action === 'findMany') {
          if (params.args?.includeDeleted) {
            delete params.args.includeDeleted;
          } else {
            if (params.args.where) {
              if (params.args.where.deletedAt === undefined) {
                params.args.where.deletedAt = null;
              }
            } else {
              params.args.where = { deletedAt: null };
            }
          }
        }
      }
      return next(params);
    });

    (this as any).$on('error', (e: any) => this.logger.error(e));
    (this as any).$on('warn', (e: any) => this.logger.warn(e));

    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async enableShutdownHooks(app: INestApplication) {
    process.on('beforeExit', async () => {
      await app.close();
    });
  }
}
