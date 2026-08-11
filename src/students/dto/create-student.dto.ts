import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CreateStudentDto {
  @ApiProperty({ example: 'Aziza Karimova' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ example: '+998901112233' })
  @IsString()
  phone: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  directionId?: string;

  @ApiProperty({ example: 'Karim Karimov' })
  @IsString()
  parentName: string;

  @ApiProperty({ example: '+998901112244' })
  @IsString()
  parentPhone: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  birthDate?: string;

  @ApiProperty({ required: false, enum: ['MALE', 'FEMALE'] })
  @IsOptional()
  @IsString()
  gender?: string;
}
