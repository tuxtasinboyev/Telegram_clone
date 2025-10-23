import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';
import { MemberRole } from '@prisma/client';

export class CreateChatMemberDto {
    @ApiProperty({
        description: 'Chatning UUID identifikatori',
        example: '550e8400-e29b-41d4-a716-446655440000',
    })
    @IsUUID()
    @IsNotEmpty()
    chatId: string;

    @ApiProperty({
        description: 'Foydalanuvchining UUID identifikatori',
        example: 'c74b0df7-4a3f-4896-bb6e-b5e78f0e98ef',
    })
    @ApiProperty({
        description: 'Chatdagi rol (OWNER qo‘shib bo‘lmaydi)',
        enum: [MemberRole.MEMBER, MemberRole.ADMIN],
        example: MemberRole.MEMBER,
        default: MemberRole.MEMBER,
    })
    @IsEnum([MemberRole.MEMBER, MemberRole.ADMIN] as const)
    @IsOptional()
    role?: MemberRole;
}
