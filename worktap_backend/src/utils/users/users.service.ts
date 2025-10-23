import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { DatabaseService } from 'src/config/database/database.service';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: DatabaseService) { }

    async ensureUserExistsById(id: string) {
        const user = await this.prisma.user.findUnique({ where: { id } });
        if (!user) throw new NotFoundException('User not found');
        return user;
    }


    async ensureUserNotExistsById(id: string) {
        const user = await this.prisma.user.findUnique({ where: { id } });
        if (user) throw new ConflictException('User already exists');
        return user
    }

    async ensureUserExistsByPhone(phone: string) {
        const user = await this.prisma.user.findUnique({ where: { phone } });
        if (!user) throw new NotFoundException('User not found');
        return user;
    }


    async ensureUserNotExistsByPhone(phone: string) {
        const user = await this.prisma.user.findUnique({ where: { phone } });
        if (user) throw new ConflictException('User already exists');
        return user
    }


    async validatePassword(password: string, hash: string) {
        const isMatch = await bcrypt.compare(password, hash);
        if (!isMatch) {
            throw new BadRequestException('Phone or password is incorrect');
        }
        return true;
    }
    async ensureUserExistsByUsername(username: string) {
        const user = await this.prisma.user.findUnique({ where: { username: username } })
        if (!user) throw new NotFoundException('user not foun')
        return user 
    }
    async ensureUserNotExistsByUsername(username: string) {
        const user = await this.prisma.user.findUnique({ where: { username: username } })
        if (user) throw new NotFoundException('user already exist')
        return user
    }
}
