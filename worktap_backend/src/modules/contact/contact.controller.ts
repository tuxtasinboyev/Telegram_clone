import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Contact } from '@prisma/client';
import { UserData } from 'src/common/decorators/auth.decorators';
import { Role } from 'src/common/decorators/role.decorator';
import { GuardService } from 'src/common/guard/guard.service';
import { RoleGuardService } from 'src/common/role_guard/role_guard.service';
import type { JwtPayload } from 'src/config/jwt/jwt.service';
import { ContactService } from './contact.service';

@ApiTags('Contacts')
@Controller('contacts')
@UseGuards(GuardService, RoleGuardService)
@ApiBearerAuth()
export class ContactController {
    constructor(private readonly contactService: ContactService) { }
    @Post(':phone')
    @ApiOperation({ summary: 'Add a new contact by phone or userId' })
    @ApiParam({ name: 'phone', description: 'entry add phone' })
    @ApiResponse({ status: 201, description: 'Contact added successfully' })
    async createContact(
        @Param('phone') phone: string,
        @UserData() user: JwtPayload
    ): Promise<Contact> {
        let normalizedPhone = phone.startsWith('+998') ? phone : `+998${phone}`;

        return this.contactService.createContact(normalizedPhone, user.id);
    }


    @Role('ADMIN', 'SUPERADMIN')
    @Get('getAllContact')
    @ApiOperation({ summary: 'Get all contacts for (Admin)' })
    @ApiResponse({ status: 200, description: 'List of contacts' })
    async getAllContacts(): Promise<Contact[]> {
        return this.contactService.getAllContact();
    }

    @Get('me')
    @ApiOperation({ summary: 'Get contacts of the logged-in user' })
    @ApiResponse({ status: 200, description: 'List of my contacts' })
    async getMyContacts(@UserData('id') userId: string): Promise<Contact[]> {
        return this.contactService.getContactMe(userId);
    }

    @Delete(':phone')
    @ApiOperation({ summary: 'Delete a contact by contactId' })
    @ApiParam({ name: 'phone', description: 'phone of the contact to delete' })
    @ApiResponse({ status: 200, description: 'Contact deleted successfully' })
    async deleteContact(
        @Param('phone') phone: string,
        @UserData() user: JwtPayload
    ): Promise<Contact> {
        let normalizedPhone = phone.startsWith('+998') ? phone : `+998${phone}`;

        return this.contactService.deleteContact(user.id, normalizedPhone);
    }
}
