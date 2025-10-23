import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    NotFoundException,
    Param,
    Post,
    Query,
    UploadedFiles,
    UseGuards,
    UseInterceptors
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserData } from 'src/common/decorators/auth.decorators';
import { GuardService } from 'src/common/guard/guard.service';
import { RoleGuardService } from 'src/common/role_guard/role_guard.service';
import { sendMessageApiBody } from 'src/common/types/api.body.types';
import { getMessages } from 'src/common/types/api.response';
import { fileStorages } from 'src/common/types/upload_types';
import type { JwtPayload } from 'src/config/jwt/jwt.service';
import { CreateMessageDto } from './dto/message.dto';
import { MessagesService } from './messages.service';


@ApiTags('Messages')
@Controller('messages')
export class MessagesController {
    constructor(private readonly messagesService: MessagesService) { }

    @UseGuards(GuardService, RoleGuardService)
    @ApiBearerAuth()
    @Post('send')
    @UseInterceptors(
        FilesInterceptor('files', 10, fileStorages(["application", "audio", "font", "image", "message", "model", "multipart", "text", "video"])),
    )
    @ApiConsumes('multipart/form-data')
    @ApiBody(sendMessageApiBody)
    @ApiQuery({ name: 'receiverId', required: false, description: 'Optional receiver user ID' })
    async sendMessage(
        @UserData() user: JwtPayload,
        @Body() body: CreateMessageDto,
        @Query('receiverId') receiverId?: string,
        @UploadedFiles() files?: Express.Multer.File[],
    ) {
        const senderId = user.id;
        if (!senderId) {
            throw new BadRequestException('Invalid token or missing user');
        }

        // ✅ Fayllarni tayyorlash
        const fileNames = files?.map(file => file.filename);

        // ✅ FAQAT BITTA createMessage chaqiruvi
        return this.messagesService.createMessage(
            senderId,
            body,
            receiverId || null,
            fileNames,
        );
    }
    @UseGuards(GuardService, RoleGuardService)
    @ApiBearerAuth()
    @Get()
    @ApiOperation({ summary: 'Foydalanuvchining barcha xabarlarini olish' })
    @ApiResponse({ status: 200, description: 'Xabarlar ro‘yxati', type: 'object' })
    @ApiResponse({ status: 404, description: 'Foydalanuvchi topilmadi' })
    async getAllMessages(@UserData() userId: JwtPayload) {
        try {
            const messages = await this.messagesService.getAllMessage(userId.id);
            return messages;
        } catch (error) {
            throw new NotFoundException(error.message);
        }
    }

    @Get('chat/:chatId')
    @ApiOperation({ summary: 'Get all messages by chatId' })
    @ApiParam({
        name: 'chatId',
        type: String,
        description: 'Unique identifier of the chat',
        example: 'c4b3c733-1c3f-4c0d-b92a-12f8baf82b5c',
    })
    @ApiResponse(getMessages)
    async getAllMessagesByChatId(@Param('chatId') chatId: string) {
        return this.messagesService.getAllMessageByChatId(chatId);
    }

    @UseGuards(GuardService, RoleGuardService)
    @ApiBearerAuth()
    @Delete(':receiverId')
    @ApiOperation({ summary: 'Sender va receiver o‘rtasidagi barcha xabarlarni o‘chirish' })
    @ApiParam({ name: 'receiverId', description: 'Receiver foydalanuvchi ID' })
    @ApiResponse({ status: 200, description: 'O‘chirildi', schema: { example: { deletedCount: 5 } } })
    @ApiResponse({ status: 404, description: 'Xabarlar topilmadi' })
    async deleteMessages(
        @Param('receiverId') receiverId: string,
        @UserData() user: JwtPayload
    ) {
        return this.messagesService.deleteMessage(user.id, receiverId);
    }

}
