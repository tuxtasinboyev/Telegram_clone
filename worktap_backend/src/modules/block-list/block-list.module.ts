import { Module } from '@nestjs/common';
import { BlocklistActionsService } from './block-list.service';
import { BlockListController } from './block-list.controller';
import { DatabaseModule } from 'src/config/database/database.module';
import { JwtModule } from '@nestjs/jwt';
import { BlocklistModule } from 'src/utils/blocklist/blocklist.module';

@Module({
  imports:[DatabaseModule,BlocklistModule,JwtModule],
  controllers: [BlockListController],
  providers: [BlocklistActionsService],
})
export class BlockListModule {}
