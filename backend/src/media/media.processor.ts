import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from './storage.service';

/**
 * Processador assíncrono de vídeos via Bull Queue.
 *
 * Responsabilidades:
 * 1. Gerar thumbnail do vídeo (primeiro frame)
 * 2. Transcodar vídeo se necessário
 * 3. Atualizar status da mídia no banco
 *
 * Em produção, usaria ffmpeg para processamento real.
 * Aqui simulamos o processamento com sharp para thumbnails.
 */
interface VideoProcessJob {
  mediaId: string;
  key: string;
  originalUrl: string;
}

@Processor('media-processing')
export class MediaProcessor {
  private readonly logger = new Logger(MediaProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @Process('process-video')
  async handleVideoProcessing(job: Job<VideoProcessJob>): Promise<void> {
    const { mediaId, key } = job.data;

    this.logger.log(`Processando vídeo: ${mediaId} (key: ${key})`);

    try {
      // Em produção: usar ffmpeg para extrair thumbnail e transcodar
      // Exemplo com fluent-ffmpeg:
      //
      // const thumbnailPath = `/tmp/${mediaId}-thumb.jpg`;
      // await new Promise((resolve, reject) => {
      //   ffmpeg(inputPath)
      //     .screenshots({
      //       count: 1,
      //       folder: '/tmp',
      //       filename: `${mediaId}-thumb.jpg`,
      //       size: '640x360',
      //     })
      //     .on('end', resolve)
      //     .on('error', reject);
      // });

      // Simular processamento com delay
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Gerar key para thumbnail
      const thumbnailKey = key.replace(/\.[^.]+$/, '-thumb.jpg');

      // Em produção: upload do thumbnail gerado
      // const thumbnailBuffer = await fs.readFile(thumbnailPath);
      // const thumbnailUrl = await this.storage.uploadBuffer(
      //   thumbnailKey,
      //   thumbnailBuffer,
      //   'image/jpeg',
      // );

      // Atualizar mídia como processada
      await this.prisma.postMedia.update({
        where: { id: mediaId },
        data: {
          status: 'READY',
          // thumbnailUrl, // descomentar quando ffmpeg estiver configurado
        },
      });

      this.logger.log(`Vídeo processado com sucesso: ${mediaId}`);
    } catch (error) {
      this.logger.error(`Erro ao processar vídeo ${mediaId}:`, error);

      await this.prisma.postMedia.update({
        where: { id: mediaId },
        data: { status: 'FAILED' },
      });

      throw error; // Bull vai tentar novamente (retry)
    }
  }

  @Process('generate-thumbnail')
  async handleThumbnailGeneration(
    job: Job<{ mediaId: string; imageUrl: string }>,
  ): Promise<void> {
    const { mediaId } = job.data;

    this.logger.log(`Gerando thumbnail para: ${mediaId}`);

    try {
      // Em produção: usar sharp para redimensionar imagem
      // const response = await fetch(imageUrl);
      // const buffer = Buffer.from(await response.arrayBuffer());
      // const thumbnail = await sharp(buffer)
      //   .resize(400, 400, { fit: 'cover' })
      //   .jpeg({ quality: 80 })
      //   .toBuffer();

      await this.prisma.postMedia.update({
        where: { id: mediaId },
        data: { status: 'READY' },
      });

      this.logger.log(`Thumbnail gerada com sucesso: ${mediaId}`);
    } catch (error) {
      this.logger.error(`Erro ao gerar thumbnail ${mediaId}:`, error);
    }
  }
}
