import {
    Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put, Req,
    UploadedFile,
    UseGuards, UseInterceptors
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { GuardService } from 'src/common/guard/guard.service';
import { RoleGuardService } from 'src/common/role_guard/role_guard.service';
import { createChatApiBody, updateChatApiBody } from 'src/common/types/api.body.types';
import { fileStorages } from 'src/common/types/upload_types';
import { ChatServices } from './chat.service';
import { CreateChatDto } from './dto/create.chat.dto';
import { UpdateChatDto } from './dto/update.chat.dto';
import { UserData } from 'src/common/decorators/auth.decorators';
import type { JwtPayload } from 'src/config/jwt/jwt.service';
import { createChat } from 'src/common/types/api.response';

@ApiTags('Chats')
@UseGuards(GuardService, RoleGuardService)
@ApiBearerAuth()
@Controller('chats')
export class ChatController {
    constructor(private readonly chatService: ChatServices) { }

    @Post()
    @ApiOperation({ summary: 'Yangi chat yaratish (fayl upload bilan)' })
    @ApiConsumes('multipart/form-data')
    @ApiBody(createChatApiBody)
    @ApiResponse({ status: 201, description: 'Chat muvaffaqiyatli yaratildi' })
    @UseInterceptors(FileInterceptor('photo', fileStorages(['image'])))
    async createChat(
        @Body() data: CreateChatDto,
        @UserData() user:JwtPayload,
        @UploadedFile() photo?: Express.Multer.File,
    ) {
        if (photo?.filename) {
            return this.chatService.createChat(data, user.id, photo.filename);
        }
        return this.chatService.createChat(data, user.id);

    }

    @Post('save-message')
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Foydalanuvchining SaveMessage chatini yaratish' })
    @ApiResponse(createChat)
    async createSaveMessageChat(@UserData() user: JwtPayload) {
        const chat = await this.chatService.createSaveMessageChat(user.id);
        return chat;
    }

    @Get(':chatId')
    @ApiOperation({ summary: 'Chatni ID bo‘yicha olish' })
    @ApiParam({ name: 'chatId', required: true, description: 'Chat ID' })
    @ApiResponse({ status: 200, description: 'Chat ma’lumotlari qaytarildi' })
    @ApiResponse({ status: 404, description: 'Chat topilmadi' })
    async getChatById(
        @Param('chatId') chatId: string,
        @UserData() user:JwtPayload,
    ) {
        return this.chatService.getChatById(chatId, user.id);
    }

    @Get()
    @ApiOperation({ summary: 'Foydalanuvchiga tegishli barcha chatlarni olish' })
    @ApiResponse({ status: 200, description: 'Foydalanuvchiga tegishli chatlar ro‘yxati' })
    async getAllChats(
        @UserData() user:JwtPayload,
    ) {
        return this.chatService.getAllChatsForUser(user.id);
    }

    @Put(':chatId')
    @ApiOperation({ summary: 'Chatni yangilash (fayl upload bilan)' })
    @ApiParam({ name: 'chatId', required: true, description: 'Yangilanishi kerak bo‘lgan chat ID' })
    @ApiConsumes('multipart/form-data')
    @ApiBody(updateChatApiBody)
    @UseInterceptors(FileInterceptor('photo', fileStorages(['image'])))
    @ApiResponse({ status: 200, description: 'Chat muvaffaqiyatli yangilandi' })
    @ApiResponse({ status: 403, description: 'Foydalanuvchi OWNER emas yoki private chatni tahrirlash mumkin emas' })
    async updateChat(
        @Param('chatId') chatId: string,
        @UserData() user:JwtPayload,
        @Body() updates: UpdateChatDto,
        @UploadedFile() photo?: Express.Multer.File
    ) {
        if (photo?.filename) {
            return this.chatService.updateChat(chatId, user.id, updates, photo.filename);
        }
        return this.chatService.updateChat(chatId, user.id, updates);

    }

    @Delete(':chatId')
    @ApiOperation({ summary: 'Chatni o‘chirish' })
    @ApiParam({ name: 'chatId', required: true, description: 'O‘chirilishi kerak bo‘lgan chat ID' })
    @ApiResponse({ status: 200, description: 'Chat muvaffaqiyatli o‘chirildi' })
    @ApiResponse({ status: 403, description: 'Foydalanuvchi OWNER emas yoki private chatni o‘chirish mumkin emas' })
    async deleteChat(
        @Param('chatId') chatId: string,
        @UserData() user:JwtPayload,
    ) {
        return this.chatService.deleteChat(chatId, user.id);
    }
}
