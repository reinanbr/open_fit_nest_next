import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from './storage.service';
import { MediaType } from '@prisma/client';

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    @InjectQueue('media-processing') private readonly mediaQueue: Queue,
  ) {}

  /** Solicitar URL de upload (presigned) */
  async requestUpload(
    userId: string,
    filename: string,
    contentType: string,
    postId?: string,
  ) {
    const isVideo = contentType.startsWith('video/');
    const folder = isVideo ? 'videos' : 'images';

    const { uploadUrl, key, publicUrl } = await this.storage.getUploadUrl(
      folder,
      filename,
      contentType,
    );

    // Criar registro de mídia no banco
    const media = await this.prisma.postMedia.create({
      data: {
        postId: postId ?? '', // será atualizado quando o post for criado
        url: publicUrl,
        type: isVideo ? MediaType.VIDEO : MediaType.IMAGE,
        status: 'PROCESSING',
      },
    });

    return {
      mediaId: media.id,
      uploadUrl,
      key,
      publicUrl,
    };
  }

  /** Confirmar que o upload foi concluído e iniciar processamento */
  async confirmUpload(mediaId: string) {
    const media = await this.prisma.postMedia.findUnique({
      where: { id: mediaId },
    });

    if (!media) {
      throw new Error('Mídia não encontrada');
    }

    if (media.type === MediaType.VIDEO) {
      // Adicionar à fila de processamento de vídeo
      await this.mediaQueue.add(
        'process-video',
        {
          mediaId: media.id,
          key: media.url.split('/').slice(-2).join('/'),
          originalUrl: media.url,
        },
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
        },
      );
    } else {
      // Adicionar à fila de geração de thumbnail
      await this.mediaQueue.add(
        'generate-thumbnail',
        {
          mediaId: media.id,
          imageUrl: media.url,
        },
        {
          attempts: 2,
          backoff: { type: 'fixed', delay: 3000 },
        },
      );
    }

    return { mediaId: media.id, status: 'processing' };
  }

  /** Listar mídia de um post */
  async getPostMedia(postId: string) {
    return this.prisma.postMedia.findMany({
      where: { postId },
      select: {
        id: true,
        url: true,
        thumbnailUrl: true,
        type: true,
        status: true,
        width: true,
        height: true,
        duration: true,
      },
    });
  }

  /** Deletar mídia */
  async deleteMedia(mediaId: string) {
    const media = await this.prisma.postMedia.findUnique({
      where: { id: mediaId },
    });

    if (!media) return;

    // Extrair key da URL
    const urlParts = media.url.split('/');
    const key = urlParts.slice(-2).join('/');

    await this.storage.deleteFile(key);

    if (media.thumbnailUrl) {
      const thumbParts = media.thumbnailUrl.split('/');
      const thumbKey = thumbParts.slice(-2).join('/');
      await this.storage.deleteFile(thumbKey);
    }

    await this.prisma.postMedia.delete({ where: { id: mediaId } });
  }
}
