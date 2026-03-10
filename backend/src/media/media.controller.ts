import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  Delete,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { MediaService } from './media.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

class RequestUploadDto {
  @IsString()
  @IsNotEmpty()
  filename!: string;

  @IsString()
  @IsNotEmpty()
  contentType!: string;

  @IsOptional()
  @IsString()
  postId?: string;
}

@ApiTags('Media')
@ApiBearerAuth()
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Solicitar URL de upload (presigned)' })
  async requestUpload(
    @CurrentUser('id') userId: string,
    @Body() dto: RequestUploadDto,
  ) {
    return this.mediaService.requestUpload(
      userId,
      dto.filename,
      dto.contentType,
      dto.postId,
    );
  }

  @Post(':id/confirm')
  @ApiOperation({ summary: 'Confirmar upload e iniciar processamento' })
  async confirmUpload(@Param('id') mediaId: string) {
    return this.mediaService.confirmUpload(mediaId);
  }

  @Get('post/:postId')
  @ApiOperation({ summary: 'Listar mídia de um post' })
  async getPostMedia(@Param('postId') postId: string) {
    return this.mediaService.getPostMedia(postId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Deletar mídia' })
  async deleteMedia(@Param('id') mediaId: string) {
    await this.mediaService.deleteMedia(mediaId);
    return { message: 'Mídia deletada' };
  }
}
