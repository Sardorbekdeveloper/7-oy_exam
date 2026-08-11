import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CreateAppealDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  studentId?: string;

  @ApiProperty({ example: 'Aziza Karimova' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ example: '+998901112233' })
  @IsString()
  phone: string;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  message: string;
}
