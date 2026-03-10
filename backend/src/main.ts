import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // ─── Segurança ────────────────────────────────────────
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  });

  // ─── Validação global de DTOs (class-validator) ───────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // ─── Filtro global de exceções ────────────────────────
  app.useGlobalFilters(new GlobalExceptionFilter());

  // ─── Interceptor de logging ───────────────────────────
  app.useGlobalInterceptors(new LoggingInterceptor());

  // ─── Prefixo global da API ────────────────────────────
  app.setGlobalPrefix('api/v1');

  // ─── Swagger (documentação da API) ────────────────────
  const config = new DocumentBuilder()
    .setTitle('OpenFit API')
    .setDescription('API da rede social fitness OpenFit')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  // ─── Iniciar servidor ─────────────────────────────────
  const port = process.env.PORT ?? 4000;
  await app.listen(port);

  logger.log(`🚀 OpenFit API rodando em http://localhost:${port}`);
  logger.log(`📚 Swagger docs em http://localhost:${port}/docs`);
}

bootstrap();
