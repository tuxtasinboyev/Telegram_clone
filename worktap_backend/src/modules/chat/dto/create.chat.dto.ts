import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChatType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateChatDto {
    @ApiProperty({
        enum: ChatType,
        description: 'Chat turi (PRIVATE, GROUP, CHANNEL)',
        example: ChatType.PRIVATE,
    })
    @IsEnum(ChatType)
    type: ChatType;

    @ApiPropertyOptional({
        description: 'Chat sarlavhasi (faqat GROUP yoki CHANNEL uchun)',
        example: 'Frontend Developer Group',
    })
    @IsOptional()
    @IsString()
    title?: string;

    @ApiPropertyOptional({
        description: 'Chat haqida qisqa ma’lumot',
        example: 'Bu yerda faqat frontend haqida gaplashamiz',
    })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({
        description: 'Chat public (hamma ko‘ra olishi mumkin) yoki private',
        example: false,
    })
    @IsOptional()
    @IsBoolean()
    isPublic?: boolean;

    @ApiPropertyOptional({
        description: 'Chatga qo‘shiladigan userlar ro‘yxati (faqat PRIVATE uchun 1 ta boshqa user bo‘lishi shart)',
        example: ['user-1-uuid'],
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @Transform(({ value }) => {
        if (!value) return [];
        return Array.isArray(value) ? value : [value];
    })
    members?: string[];
}
