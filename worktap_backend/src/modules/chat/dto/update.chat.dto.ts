import { ApiPropertyOptional } from '@nestjs/swagger';
import { ChatType } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';

export class UpdateChatDto {
    @ApiPropertyOptional({
        enum: ChatType,
        description: 'Chat turi (PRIVATE, GROUP, CHANNEL)',
    })
    @IsOptional()
    @IsEnum(ChatType)
    type?: ChatType;

    @ApiPropertyOptional({ description: 'Chat sarlavhasi' })
    @IsOptional()
    @IsString()
    title?: string;

    @ApiPropertyOptional({ description: 'Chat haqida ma’lumot' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ description: 'Chat public yoki private' })
    @IsOptional()
    @IsBoolean()
    isPublic?: boolean;
}
