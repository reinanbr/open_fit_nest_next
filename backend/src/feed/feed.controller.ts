import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FeedService } from './feed.service';
import {
  CreatePostDto,
  CreateWorkoutPostDto,
  CreateCommentDto,
} from './dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Feed')
@Controller('feed')
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  // ─── Feed personalizado ───────────────────────────────

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Feed personalizado (posts dos seguidos)' })
  async getFeed(
    @CurrentUser('id') userId: string,
    @Query('cursor') cursor?: string,
    @Query('take') take?: string,
  ) {
    return this.feedService.getFeed(userId, cursor, take ? parseInt(take) : undefined);
  }

  // ─── Feed global (explorar) ───────────────────────────

  @Public()
  @Get('explore')
  @ApiOperation({ summary: 'Feed global (explorar)' })
  async explore(
    @Query('cursor') cursor?: string,
    @Query('take') take?: string,
  ) {
    return this.feedService.getExploreFeed(cursor, take ? parseInt(take) : undefined);
  }

  // ─── Posts de um usuário ──────────────────────────────

  @Public()
  @Get('user/:username')
  @ApiOperation({ summary: 'Posts de um usuário' })
  async getUserPosts(
    @Param('username') username: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.feedService.getUserPosts(username, cursor);
  }

  // ─── Post único ───────────────────────────────────────

  @Public()
  @Get('post/:id')
  @ApiOperation({ summary: 'Detalhes de um post' })
  async getPost(@Param('id') id: string) {
    return this.feedService.getPost(id);
  }

  // ─── Criar post ───────────────────────────────────────

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar novo post' })
  async createPost(
    @CurrentUser('id') userId: string,
    @Body() dto: CreatePostDto,
  ) {
    return this.feedService.createPost(userId, dto);
  }

  // ─── Criar post de treino ─────────────────────────────

  @Post('workout')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publicar treino (com XP)' })
  async createWorkoutPost(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateWorkoutPostDto,
  ) {
    return this.feedService.createWorkoutPost(userId, dto);
  }

  // ─── Deletar post ────────────────────────────────────

  @Delete('post/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Deletar post' })
  async deletePost(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.feedService.deletePost(userId, id);
  }

  // ─── Like / Unlike ───────────────────────────────────

  @Post('post/:id/like')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Curtir post' })
  async likePost(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.feedService.likePost(userId, id);
  }

  @Delete('post/:id/like')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover curtida' })
  async unlikePost(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.feedService.unlikePost(userId, id);
  }

  // ─── Comentários ──────────────────────────────────────

  @Public()
  @Get('post/:id/comments')
  @ApiOperation({ summary: 'Listar comentários de um post' })
  async getComments(
    @Param('id') id: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.feedService.getComments(id, cursor);
  }

  @Post('post/:id/comments')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Comentar em um post' })
  async addComment(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.feedService.addComment(userId, id, dto);
  }

  // ─── Share ────────────────────────────────────────────

  @Post('post/:id/share')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Compartilhar post' })
  async sharePost(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.feedService.sharePost(userId, id);
  }
}
