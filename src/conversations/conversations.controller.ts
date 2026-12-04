import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ConversationsService } from './conversations.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { ListMessagesDto } from './dto/list-messages.dto.js';

@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @HttpCode(200)
  @Post()
  open(
    @Req() req: { user: { sub: string } },
    @Body() dto: CreateConversationDto,
  ) {
    return this.conversations.findOrCreate(req.user.sub, dto.userId);
  }

  @Get()
  list(@Req() req: { user: { sub: string } }) {
    return this.conversations.list(req.user.sub);
  }

  @Get(':id/messages')
  messages(
    @Req() req: { user: { sub: string } },
    @Param('id', ParseIntPipe) id: number,
    @Query() q: ListMessagesDto,
  ) {
    return this.conversations.messages(req.user.sub, id, q.before, q.limit);
  }
}