import { Body, Controller, Get, NotFoundException, Post, Query } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterAuthDto } from './dto/register-auth.dto/register-auth.dto';
import { LoginAuthDto } from './dto/login-auth.dto/login-auth.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  async register(@Body() dto: RegisterAuthDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({ status: 200, description: 'User logged in successfully' })
  async login(@Body() dto: LoginAuthDto) {
    return this.authService.login(dto);
  }

  @Get('exist')
  @ApiOperation({ summary: 'Check if user exists by phone number' })
  @ApiQuery({ name: 'phone', type: String, description: 'User phone number' })
  @ApiResponse({ status: 200, description: 'User exists and tokens returned' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async existUser(@Query('phone') phone: string) {
    try {
      return await this.authService.existUser(phone);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw error;
    }
  }
}
