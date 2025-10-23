import { Module } from '@nestjs/common';
import { ContactService } from './contact.service';
import { ContactController } from './contact.controller';
import { DatabaseModule } from 'src/config/database/database.module';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from 'src/utils/users/users.module';

@Module({
  imports:[DatabaseModule,JwtModule,UsersModule],
  providers: [ContactService],
  controllers: [ContactController]
})
export class ContactModule {}
