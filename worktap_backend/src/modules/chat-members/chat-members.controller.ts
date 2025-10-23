import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MemberRole } from '@prisma/client';
import { UserData } from 'src/common/decorators/auth.decorators';
import type { JwtPayload } from 'src/config/jwt/jwt.service';
import { ChatMembersService } from './chat-members.service';
import { CreateChatMemberDto } from './dto/create-chat-member.dto';
import { GuardService } from 'src/common/guard/guard.service';
import { RoleGuardService } from 'src/common/role_guard/role_guard.service';

@ApiTags('Chat Members')
@UseGuards(GuardService,RoleGuardService)
@ApiBearerAuth()
@Controller('chat-members')
export class ChatMembersController {
    constructor(private readonly chatMembersService: ChatMembersService) { }

    /**
     * ✅ Chatga yangi a’zo qo‘shish
     */

    @Post()
    @ApiOperation({ summary: 'Chatga yangi a’zo qo‘shish' })
    @ApiQuery({
        name: 'phone',
        type: String,
        required: false,
        description: 'Qo‘shilayotgan a’zoning telefon raqami'
    })
    async addChatMember(
        @Body() dto: CreateChatMemberDto,
        @UserData() user: JwtPayload,
        @Query('phone') phone: string,
    ) {
        console.log("userId: ", user.id);

        return this.chatMembersService.addChatMember(dto, phone, user.id);
    }

    /**
     * ✅ Chat a’zosining rolini yangilash
     */
    @Patch(':chatId/:memberId')
    @ApiOperation({ summary: 'Chat a’zosining rolini yangilash' })
    async updateChatMember(
        @Param('chatId') chatId: string,
        @Param('memberId') memberId: string,
        @Body('role') role: MemberRole,

    ) {
        return this.chatMembersService.updateChatMember(
            chatId,
            memberId,
            role,
        );
    }

    /**
     * ✅ Chatdan a’zoni chiqarib yuborish
     */
    @Delete(':chatId/:memberId')
    @ApiOperation({ summary: 'Chatdan a’zoni chiqarib yuborish' })
    async removeChatMember(
        @Param('chatId') chatId: string,
        @Param('memberId') memberId: string,

    ) {
        return this.chatMembersService.removeChatMember(
            chatId,
            memberId,
        );
    }

    /**
     * ✅ Chatdagi barcha a’zolarni olish
     */
    @Get(':chatId')
    @ApiOperation({ summary: 'Chatdagi barcha a’zolarni olish' })
    async getChatMembers(@Param('chatId') chatId: string) {
        return this.chatMembersService.getChatMembers(chatId);
    }

    /**
     * ✅ Foydalanuvchining barcha chatlarini olish
     */
    @Get('user/chats')
    @ApiOperation({ summary: 'Foydalanuvchining barcha chatlarini olish' })
    async getUserChats(@UserData() userId: JwtPayload) {
        return this.chatMembersService.getUserChats(userId.id);
    }
}
