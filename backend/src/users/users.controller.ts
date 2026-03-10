import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('search')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Buscar usuários por nome ou username' })
  async search(@Query('q') query: string) {
    return this.usersService.searchUsers(query);
  }

  @Public()
  @Get(':username')
  @ApiOperation({ summary: 'Perfil público de um usuário' })
  async getProfile(@Param('username') username: string) {
    return this.usersService.getProfile(username);
  }

  @Put('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar perfil do usuário autenticado' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(userId, dto);
  }

  @Post(':username/follow')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Seguir um usuário' })
  async follow(
    @CurrentUser('id') userId: string,
    @Param('username') username: string,
  ) {
    return this.usersService.follow(userId, username);
  }

  @Delete(':username/follow')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Deixar de seguir um usuário' })
  async unfollow(
    @CurrentUser('id') userId: string,
    @Param('username') username: string,
  ) {
    return this.usersService.unfollow(userId, username);
  }

  @Public()
  @Get(':username/followers')
  @ApiOperation({ summary: 'Listar seguidores de um usuário' })
  async getFollowers(
    @Param('username') username: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.usersService.getFollowers(username, cursor);
  }

  @Public()
  @Get(':username/following')
  @ApiOperation({ summary: 'Listar seguidos de um usuário' })
  async getFollowing(
    @Param('username') username: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.usersService.getFollowing(username, cursor);
  }
}
