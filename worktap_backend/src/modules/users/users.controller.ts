import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { GuardService } from 'src/common/guard/guard.service';
import { Role } from 'src/common/decorators/role.decorator';
import { RoleGuardService } from 'src/common/role_guard/role_guard.service';
import { CreateUserApiBody, UpdateMeApiBody } from 'src/common/types/api.body.types';
import { userGetResponse, userGetResponseByUsername } from 'src/common/types/api.response';
import { fileStorages } from 'src/common/types/upload_types';
import { GetUsersQueryDto } from 'src/utils/helper';
import { CreateUserDto } from './dto/create.user.dto';
import { UsersServices } from './users.service';
import { UserData } from 'src/common/decorators/auth.decorators';
import type { JwtPayload } from 'src/config/jwt/jwt.service';

@Controller('users')
export class UsersController {
    constructor(private userService: UsersServices) { }
    @UseGuards(GuardService, RoleGuardService)
    @Role('ADMIN')
    @Post('create-user')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Uy ma`lumotlarini yangilash' })
    @ApiConsumes('multipart/form-data')
    @ApiBody(CreateUserApiBody)
    @UseInterceptors(FileInterceptor('avatar', fileStorages(['image'])))
    async createUserForAdmin(@Body() data: CreateUserDto, @UploadedFile() file: Express.Multer.File) {
        return this.userService.createUserForAdmin(data, file.filename)
    }

    @Get('all')
    @ApiOperation({ summary: 'Barcha foydalanuvchilarni olish' })
    @ApiResponse({ status: 200, description: 'Foydalanuvchilar ro‘yxati', type: [Object] })
    async getAllUsers(@Query() query: GetUsersQueryDto) {
        const { skip, take, orderBy } = query;
        return this.userService.getAllUsers({ skip, take, orderBy });
    }

    @UseGuards(GuardService, RoleGuardService)
    @Get('getMe')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'uzi haqida malumotlarni olish' })
    @ApiResponse({ status: 200, description: 'malumotlar ro‘yxati', type: [Object] })
    async getMe(@UserData() user: JwtPayload) {
        return this.userService.getMe(user.id);
    }
    @Get(':id')
    @ApiOperation({ summary: 'ID bo‘yicha foydalanuvchini olish' })
    @ApiParam({
        name: 'id',
        description: 'Foydalanuvchi ID si',
        type: String,
        example: 'e4b8c8e4-1234-5678-9abc-def012345678',
    })
    @ApiResponse(userGetResponse())
    @ApiResponse({ status: 404, description: 'Foydalanuvchi topilmadi' })
    async getOneUserById(@Param('id') id: string) {
        return this.userService.getOneUserById(id);
    }
    @ApiResponse(userGetResponseByUsername())
    @ApiResponse({ status: 404, description: 'Foydalanuvchi topilmadi' })
    async getOneUserByUsername(@Param('username') username: string) {
        return this.userService.getOneUserByUsername(username);
    }


    @UseGuards(GuardService, RoleGuardService)
    @Role('ADMIN')
    @Put('update/:id')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Foydalanuvchi ma’lumotlarini yangilash (Admin uchun)' })
    @ApiParam({ name: 'id', description: 'Yangilanadigan foydalanuvchi IDsi', example: 'uuid' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({ ...UpdateMeApiBody })
    @ApiResponse({ status: 200, description: 'Yangilangan foydalanuvchi ma’lumotlari' })
    @UseInterceptors(FileInterceptor('avatar', fileStorages(['image'])))
    async updateUserForAdmin(
        @Param('id') id: string,
        @Body() data: Partial<CreateUserDto>,
        @UploadedFile() file?: Express.Multer.File
    ) {
        const avatarFileName = file?.filename;
        if (avatarFileName) {
            return this.userService.updateUserForAdmin(id, data, avatarFileName);
        }
        return this.userService.updateUserForAdmin(id, data);
    }

    @UseGuards(GuardService, RoleGuardService)
    @Patch('update-me')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Foydalanuvchi o\'z ma’lumotlarini yangilash ' })
    @ApiConsumes('multipart/form-data')
    @ApiBody(UpdateMeApiBody)
    @ApiResponse({ status: 200, description: 'Yangilangan foydalanuvchi ma’lumotlari' })
    @UseInterceptors(FileInterceptor('avatar', fileStorages(['image'])))
    async updateMe(
        @UserData() user:JwtPayload,
        @Body() data: Partial<CreateUserDto>,
        @UploadedFile() file?: Express.Multer.File
    ) {
        const avatarFileName = file?.filename;
        if (avatarFileName) {
            return this.userService.updateMe(user.id, data, avatarFileName);
        }
        return this.userService.updateMe(user.id, data);
    }
}
