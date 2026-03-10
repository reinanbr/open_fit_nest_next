import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { CreateDmRoomDto } from './dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Chat')
@ApiBearerAuth()
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('rooms')
  @ApiOperation({ summary: 'Listar salas de chat do usuário' })
  async getRooms(@CurrentUser('id') userId: string) {
    return this.chatService.getUserRooms(userId);
  }

  @Post('rooms/dm')
  @ApiOperation({ summary: 'Criar ou acessar sala de DM' })
  async createDmRoom(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateDmRoomDto,
  ) {
    return this.chatService.getOrCreateDmRoom(userId, dto.targetUserId);
  }

  @Get('rooms/:roomId/messages')
  @ApiOperation({ summary: 'Listar mensagens de uma sala' })
  async getMessages(
    @CurrentUser('id') userId: string,
    @Param('roomId') roomId: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.chatService.getRoomMessages(userId, roomId, cursor);
  }

  @Post('rooms/:roomId/read')
  @ApiOperation({ summary: 'Marcar mensagens como lidas' })
  async markRead(
    @CurrentUser('id') userId: string,
    @Param('roomId') roomId: string,
  ) {
    await this.chatService.markAsRead(userId, roomId);
    return { message: 'Mensagens marcadas como lidas' };
  }
}
