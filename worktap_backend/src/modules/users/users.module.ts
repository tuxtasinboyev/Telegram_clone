import { Module } from '@nestjs/common';
import { DatabaseModule } from 'src/config/database/database.module';
import { UsersModule } from 'src/utils/users/users.module';
import { UsersController } from './users.controller';
import { UsersServices } from './users.service';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [DatabaseModule, UsersModule,JwtModule],
  providers: [UsersServices],
  controllers: [UsersController]
})
export class UsersModules { }
