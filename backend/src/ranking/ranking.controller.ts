import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RankingService } from './ranking.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Ranking')
@Controller('ranking')
export class RankingController {
  constructor(private readonly rankingService: RankingService) {}

  @Public()
  @Get('global')
  @ApiOperation({ summary: 'Leaderboard global' })
  async getGlobalLeaderboard(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.rankingService.getGlobalLeaderboard(
      page ? parseInt(page) : 1,
      pageSize ? parseInt(pageSize) : 20,
    );
  }

  @Get('friends')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Leaderboard entre amigos' })
  async getFriendsLeaderboard(@CurrentUser('id') userId: string) {
    return this.rankingService.getFriendsLeaderboard(userId);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Minha posição no ranking e stats' })
  async getMyStats(@CurrentUser('id') userId: string) {
    return this.rankingService.getUserStats(userId);
  }

  @Get('me/rank')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Minha posição no ranking global' })
  async getMyRank(@CurrentUser('id') userId: string) {
    return this.rankingService.getUserRank(userId);
  }

  @Get('badges')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar todas as badges disponíveis' })
  async getAllBadges() {
    return this.rankingService.getAllBadges();
  }

  @Get('badges/:userId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Badges de um usuário' })
  async getUserBadges(@Param('userId') userId: string) {
    return this.rankingService.getUserBadges(userId);
  }

  @Public()
  @Get('stats/:userId')
  @ApiOperation({ summary: 'Stats de um usuário' })
  async getUserStats(@Param('userId') userId: string) {
    return this.rankingService.getUserStats(userId);
  }
}
