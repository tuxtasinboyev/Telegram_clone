import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiBody } from '@nestjs/swagger';
import { BlocklistActionsService } from './block-list.service';
import { BlockUserDto } from './dto/blocklist.dto';
import { GuardService } from 'src/common/guard/guard.service';
import { RoleGuardService } from 'src/common/role_guard/role_guard.service';

@ApiTags('Block List')
@ApiBearerAuth()
@UseGuards(GuardService,RoleGuardService)
@Controller('block-list')
export class BlockListController {
    constructor(private readonly blocklistActionsService: BlocklistActionsService) { }

    @Post('block')
    @ApiOperation({ summary: 'Foydalanuvchini bloklash' })
    @ApiResponse({ status: 201, description: 'Foydalanuvchi muvaffaqiyatli bloklandi' })
    @ApiBody({ type: BlockUserDto })
    async blockUser(@Req() req, @Body() body: BlockUserDto) {
        const userId = req.user.id; 
        return this.blocklistActionsService.blockUser(userId, body.blockedId);
    }

    @Delete('unblock/:blockedId')
    @ApiOperation({ summary: 'Foydalanuvchini blokdan chiqarish' })
    @ApiResponse({ status: 200, description: 'Foydalanuvchi blokdan chiqarildi' })
    @ApiParam({ name: 'blockedId', description: 'Blokdan chiqariladigan foydalanuvchi ID' })
    async unblockUser(@Req() req, @Param('blockedId') blockedId: string) {
        const userId = req.user.id;
        return this.blocklistActionsService.unblockUser(userId, blockedId);
    }

    @Get('blocked')
    @ApiOperation({ summary: 'Men bloklagan foydalanuvchilar ro‘yxati' })
    @ApiResponse({ status: 200, description: 'Bloklangan foydalanuvchilar qaytariladi' })
    async getBlockedUsers(@Req() req) {
        const userId = req.user.id;
        return this.blocklistActionsService.getBlockedUsers(userId);
    }

    @Get('blocked-me')
    @ApiOperation({ summary: 'Meni kim bloklaganini ko‘rish' })
    @ApiResponse({ status: 200, description: 'Sizni bloklagan foydalanuvchilar qaytariladi' })
    async getWhoBlockedMe(@Req() req) {
        const userId = req.user.id;
        return this.blocklistActionsService.getWhoBlockedMe(userId);
    }
}
