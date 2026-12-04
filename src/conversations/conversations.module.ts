import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ConversationsController } from './conversations.controller.js';
import { ConversationsService } from './conversations.service.js';

@Module({
  imports: [AuthModule], // нужен для JwtAuthGuard
  controllers: [ConversationsController],
  providers: [ConversationsService],
})
export class ConversationsModule {}