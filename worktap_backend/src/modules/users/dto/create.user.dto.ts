import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsPhoneNumber, IsString } from 'class-validator';

export class CreateUserDto {
    @ApiProperty({
        description: "Foydalanuvchining telefon raqami",
        example: "+998901234567",
    })
    @IsNotEmpty()
    @IsPhoneNumber('UZ')
    phone: string;

    @ApiPropertyOptional({
        description: "Foydalanuvchining to‘liq ismi",
        example: "John Doe",
    })
    @IsOptional()
    @IsString()
    displayName?: string;
    @ApiPropertyOptional({
        description: "Foydalanuvchining to‘liq username",
        example: "@omadbektuxtasinboyev_17_09",
    })
    @IsOptional()
    @IsString()
    username?: string;

    @ApiPropertyOptional({
        description: "Foydalanuvchi haqida qisqacha ma’lumot",
        example: "Web developer",
    })
    @IsOptional()
    @IsString()
    bio?: string;

    @ApiProperty({
        description: "Foydalanuvchining paroli",
        example: "strongPassword123",
    })
    @IsNotEmpty()
    @IsString()
    password: string;

    @ApiPropertyOptional({
        description: "Foydalanuvchi roli",
        enum: UserRole,
        default: UserRole.USER,
    })
    @IsOptional()
    @IsEnum(UserRole)
    role?: UserRole = UserRole.USER;
}
