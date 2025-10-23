import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash } from 'bcrypt';
import { DatabaseService } from 'src/config/database/database.service';
import { JwtServices } from 'src/config/jwt/jwt.service';
import { VerificationService } from 'src/modules/auth/verification/verification.service';
import { EVeriification } from 'src/utils/helper';
import { UsersService } from 'src/utils/users/users.service';
import { LoginAuthDto } from './dto/login-auth.dto/login-auth.dto';
import { RegisterAuthDto } from './dto/register-auth.dto/register-auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: DatabaseService,
    private configService: ConfigService,
    private verificationSe: VerificationService,
    private userService: UsersService,
    private jwt: JwtServices,
  ) { }

  async register(payload: RegisterAuthDto) {
    await this.verificationSe.checkConfirim({
      type: EVeriification.REGISTER,
      phone: payload.phone,
      otp: payload.otp,
    });

    const { phone, password } = payload;

    const Existsuser = await this.prisma.user.findUnique({ where: { phone: phone } })
    if (Existsuser) {
      const { passwordHash, ...safeUser } = Existsuser
      const accessToken = await this.jwt.generateAccessToken(Existsuser);
      const refreshToken = await this.jwt.generateRefreshToken(Existsuser)
      return {
        accessToken,
        refreshToken,
        safeUser
      }
    }
    if (payload.username) {
      await this.userService.ensureUserNotExistsByUsername(payload.username)
    }

    if (password) {
      const hashPassword = await hash(password, 10);
      payload.password = hashPassword;
    }

    const user = await this.prisma.user.create({
      data: {
        phone: payload.phone,
        passwordHash: payload.password ? payload.password : "",
        displayName: payload.fullName,
        username: payload.username ? payload.username : ''
      },
    });

    const accessToken = await this.jwt.generateAccessToken(user);
    const refreshToken = await this.jwt.generateRefreshToken(user)
    const { passwordHash, ...safeUser } = user
    return {
      safeUser,
      accessToken,
      refreshToken
    };
  }
  async existUser(phone: string) {
    const Existsuser = await this.prisma.user.findUnique({ where: { phone: phone } })
    if (!Existsuser) throw new NotFoundException('user not found')
    const accessToken = await this.jwt.generateAccessToken(Existsuser);
    const refreshToken = await this.jwt.generateRefreshToken(Existsuser)
    const { passwordHash, ...safeUser } = Existsuser

    return {
      safeUser,
      accessToken,
      refreshToken
    }
  }


  async login(payload: LoginAuthDto) {
    const { phone, password } = payload;

    const user = await this.prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    await this.userService.validatePassword(payload.password, user.passwordHash!)

    const accessToken = await this.jwt.generateAccessToken(user)
    const refreshToken = await this.jwt.generateAccessToken(user)
    const { passwordHash, ...safeUser } = user
    return {
      safeUser,
      accessToken,
      refreshToken
    };
  }
}
