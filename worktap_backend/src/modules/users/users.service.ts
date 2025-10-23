import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { User } from '@prisma/client';
import * as bcrypt from "bcrypt";
import { GetUserAll, GetUserByIdQuery, GetUserByUsernameQuery } from 'src/common/types/api.query';
import { unlinkFile } from 'src/common/types/file.cotroller.typpes';
import { urlGenerator } from 'src/common/types/generator.types';
import { DatabaseService } from 'src/config/database/database.service';
import { UsersService } from 'src/utils/users/users.service';
import { CreateUserDto } from './dto/create.user.dto';
@Injectable()
export class UsersServices {
    constructor(private prisma: DatabaseService, private userService: UsersService, private config: ConfigService) { }

    async createUserForAdmin(data: CreateUserDto, img: string) {
        await this.userService.ensureUserNotExistsByPhone(data.phone)
        const passwordHash = await bcrypt.hash(data.password, 10)
        const fileUploads = urlGenerator(this.config, img)
        const createUser = await this.prisma.user.create({
            data: {
                phone: data.phone,
                bio: data.bio,
                displayName: data.displayName,
                isActive: true,
                avatarUrl: fileUploads,
                passwordHash: passwordHash,
                role: data.role
            }
        })
        return {
            createUser
        }
    }
    async getAllUsers(options?: { skip?: number | string; take?: number | string; orderBy?: string }) {
        let { skip = 0, take = 50, orderBy = 'createdAt' } = options || {};

        skip = typeof skip === 'string' ? parseInt(skip, 10) : skip;
        take = typeof take === 'string' ? parseInt(take, 10) : take;

        const users = await this.prisma.user.findMany(GetUserAll(take, skip));

        return users;
    }
    async getMe(userId: string) {
        await this.userService.ensureUserExistsById(userId)
        const user = await this.prisma.user.findUnique(GetUserByIdQuery(userId))
        return user

    }
    async getOneUserById(id: string) {
        const user = await this.prisma.user.findUnique(GetUserByIdQuery(id));

        if (!user) {
            throw new NotFoundException(`Foydalanuvchi ID: ${id} topilmadi`);
        }

        return user;
    }
    async getOneUserByUsername(username: string) {
        const user = await this.prisma.user.findUnique(GetUserByUsernameQuery(username));

        if (!user) {
            throw new NotFoundException(`Foydalanuvchi ID: ${username} topilmadi`);
        }

        return user;
    }
    async updateUserForAdmin(
        id: string,
        data: Partial<CreateUserDto>,
        avatar?: string
    ) {
        const user = await this.userService.ensureUserExistsById(id)

        if (user.avatarUrl) {
            const fileName = user.avatarUrl.split("/").at(-1)
            unlinkFile(fileName || "")
        }

        const query: Partial<User> = { ...data }
        if (data.password) {
            const hashPassword = await bcrypt.hash(data.password, 10);
            data = { ...data, password: hashPassword };
        }

        if (data.phone && data.phone !== user.phone) {
            await this.userService.ensureUserNotExistsByPhone(data.phone)
        }
        if (data.username) {
            await this.userService.ensureUserNotExistsByUsername(data.username)
        }

        if (avatar) {
            query.avatarUrl = urlGenerator(this.config, avatar)

        }

        const updatedUser = await this.prisma.user.update({
            where: { id: id },
            data: {
                displayName: data.displayName,
                username: data.username,
                passwordHash: data.password,
                phone: data.phone,
                role: data.role,
                avatarUrl: query.avatarUrl
            },
        });

        const { passwordHash, ...safeUser } = updatedUser
        return safeUser;
    }
    async updateMe(userId: string, data: Partial<Omit<CreateUserDto, 'role'>>, avatar?: string) {
        // console.log(data);
        console.log("UpdateMe service ichida -> userId:", userId, "data:", data);

        const user = await this.userService.ensureUserExistsById(userId)
        if (user.avatarUrl) {
            const fileName = user.avatarUrl.split("/").at(-1)
            unlinkFile(fileName || "")
        }
        console.log("salom", user);
        const query: Partial<User> = { ...data }
        if (data.password) {
            const hashPassword = await bcrypt.hash(data.password, 10);
            data = { ...data, password: hashPassword };
        }

        if (data.phone && data.phone !== user.phone) {
            await this.userService.ensureUserNotExistsByPhone(data.phone)
        }
        if (data.username) {
            await this.userService.ensureUserNotExistsByUsername(data.username)
        }

        if (avatar) {
            query.avatarUrl = urlGenerator(this.config, avatar)

        }

        const updatedUser = await this.prisma.user.update({
            where: { id: userId },
            data: {
                displayName: data.displayName,
                username: data.username,
                passwordHash: data.password,
                phone: data.phone,
                avatarUrl: query.avatarUrl
            },
        });
        console.log(updatedUser);


        const { passwordHash, ...safeUser } = updatedUser
        return safeUser;
    }
    async deleteUser({ username, id }: { username?: string; id?: string }) {
        if ((!username && !id) || (username && id)) {
            throw new BadRequestException(
                'Foydalanuvchini o‘chirish uchun faqat bitta identifikator kerak: id yoki username',
            );
        }

        try {
            if (username) {
                await this.userService.ensureUserExistsByUsername(username);
                await this.prisma.user.delete({ where: { username } });
            } else if (id) {
                await this.userService.ensureUserExistsById(id);
                await this.prisma.user.delete({ where: { id } });
            }

            return { message: 'Foydalanuvchi muvaffaqiyatli o‘chirildi' };
        } catch (error) {
            if (error.code === 'P2025') {
                throw new NotFoundException('Foydalanuvchi topilmadi');
            }
            throw error;
        }
    }


}



