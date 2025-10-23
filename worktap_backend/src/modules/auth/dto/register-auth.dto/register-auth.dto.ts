import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RegisterAuthDto {
  @ApiProperty({ example: '+998901234567' })
  @IsNotEmpty()
  @IsString()
  phone: string;

  @ApiProperty({ example: 'securePassword123' })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiProperty({ example: '1234' })
  @IsOptional()
  @IsString()
  otp: string;

  @ApiProperty({ example: 'Ali Valiyev' })
  @IsString()
  fullName?: string;

  @ApiProperty({ example: 'AliValiyev' })
  @IsOptional()
  @IsString()
  username?: string
}
