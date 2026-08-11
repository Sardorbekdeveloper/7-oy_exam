import { Field, ObjectType, InputType, Int, Float } from '@nestjs/graphql';

@ObjectType()
export class DirectionType {
  @Field() id: string;
  @Field() name: string;
}

@ObjectType()
export class TeacherType {
  @Field() id: string;
  @Field() fullName: string;
  @Field() phone: string;
  @Field({ nullable: true }) photoUrl?: string;
}

@ObjectType()
export class StudentType {
  @Field() id: string;
  @Field() fullName: string;
  @Field() phone: string;
  @Field({ nullable: true }) directionId?: string;
  @Field() parentName: string;
  @Field() parentPhone: string;
  @Field({ nullable: true }) photoUrl?: string;
}

@ObjectType()
export class GroupType {
  @Field() id: string;
  @Field() name: string;
  @Field() lessonDays: string;
  @Field() startTime: string;
  @Field() endTime: string;
  @Field(() => Int) studentCount: number;
}

@ObjectType()
export class DashboardStatisticsType {
  @Field(() => Int) totalStudents: number;
  @Field(() => Int) totalTeachers: number;
  @Field(() => Int) newStudentsThisMonth: number;
  @Field(() => Int) totalGroups: number;
}

@ObjectType()
export class AttendanceStatisticsType {
  @Field(() => Int) totalLessons: number;
  @Field(() => Int) presentCount: number;
  @Field(() => Int) absentCount: number;
  @Field(() => Int) lateCount: number;
  @Field(() => Int) excusedCount: number;
  @Field(() => Float) attendancePercentage: number;
}

@InputType()
export class CreateStudentInput {
  @Field() fullName: string;
  @Field() phone: string;
  @Field({ nullable: true }) directionId?: string;
  @Field() parentName: string;
  @Field() parentPhone: string;
}

@InputType()
export class UpdateStudentInput {
  @Field({ nullable: true }) fullName?: string;
  @Field({ nullable: true }) phone?: string;
  @Field({ nullable: true }) directionId?: string;
  @Field({ nullable: true }) parentName?: string;
  @Field({ nullable: true }) parentPhone?: string;
}

@InputType()
export class CreateGroupInput {
  @Field() name: string;
  @Field() directionId: string;
  @Field() teacherId: string;
  @Field() lessonDays: string;
  @Field() startTime: string;
  @Field() endTime: string;
}

@InputType()
export class UpdateGroupInput {
  @Field({ nullable: true }) name?: string;
  @Field({ nullable: true }) lessonDays?: string;
  @Field({ nullable: true }) startTime?: string;
  @Field({ nullable: true }) endTime?: string;
}

@InputType()
export class MarkAttendanceInput {
  @Field() groupId: string;
  @Field() studentId: string;
  @Field() date: string;
  @Field() status: string;
}
