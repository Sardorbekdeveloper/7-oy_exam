import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { QueryPaymentsDto } from './dto/query-payments.dto';
import { resolvePagination, buildMeta } from '../common/utils/pagination.util';

const ALLOWED_SORT_FIELDS = ['createdAt', 'paymentDate', 'amount'];

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePaymentDto) {
    const student = await this.prisma.student.findFirst({ where: { id: dto.studentId } });
    if (!student) throw new NotFoundException('Student not found');

    return this.prisma.payment.create({
      data: {
        studentId: dto.studentId,
        groupId: dto.groupId,
        teacherId: dto.teacherId,
        amount: new Prisma.Decimal(dto.amount),
        paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : new Date(),
        description: dto.description,
        status: PaymentStatus.PAID,
      },
      include: { student: true, group: { include: { teacher: true, direction: true } } },
    });
  }

  async findAll(query: QueryPaymentsDto) {
    const pagination = resolvePagination(query, ALLOWED_SORT_FIELDS, 'paymentDate');
    const where = this.buildWhere(query);

    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
        include: { student: true, group: { include: { teacher: true, direction: true } } },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      items: items.map((p, idx) => this.toListItem(p, pagination.skip + idx + 1)),
      meta: buildMeta(pagination.page, pagination.limit, total),
    };
  }

  async findOne(id: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { id },
      include: { student: true, group: { include: { teacher: true, direction: true } } },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async update(id: string, dto: UpdatePaymentDto) {
    await this.findOne(id);
    return this.prisma.payment.update({
      where: { id },
      data: {
        ...dto,
        amount: dto.amount !== undefined ? new Prisma.Decimal(dto.amount) : undefined,
        paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : undefined,
      },
      include: { student: true, group: { include: { teacher: true, direction: true } } },
    });
  }

  async findByStudent(studentId: string, query: QueryPaymentsDto) {
    return this.findAll({ ...query, studentId });
  }

  async findByGroup(groupId: string, query: QueryPaymentsDto) {
    return this.findAll({ ...query, groupId });
  }

  private buildWhere(query: QueryPaymentsDto) {
    const where: any = {};
    if (query.studentId) where.studentId = query.studentId;
    if (query.groupId) where.groupId = query.groupId;
    if (query.status) where.status = query.status;

    if (query.month && query.year) {
      const start = new Date(query.year, query.month - 1, 1);
      const end = new Date(query.year, query.month, 1);
      where.paymentDate = { gte: start, lt: end };
    } else if (query.from || query.to) {
      where.paymentDate = {};
      if (query.from) where.paymentDate.gte = new Date(query.from);
      if (query.to) where.paymentDate.lte = new Date(query.to);
    }

    return where;
  }

  private toListItem(payment: any, number: number) {
    return {
      number,
      id: payment.id,
      student: payment.student
        ? { id: payment.student.id, fullName: payment.student.fullName, phone: payment.student.phone }
        : null,
      direction: payment.group?.direction?.name ?? null,
      teacher: payment.group?.teacher
        ? { id: payment.group.teacher.id, fullName: payment.group.teacher.fullName }
        : null,
      amount: payment.amount,
      paymentDate: payment.paymentDate,
      status: payment.status,
      description: payment.description,
    };
  }
}
