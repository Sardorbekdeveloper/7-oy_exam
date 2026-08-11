import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateTeacherDto {
  @ApiProperty({ example: 'Sardor Alimov' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ example: '+998901234567' })
  @IsString()
  phone: string;
}
