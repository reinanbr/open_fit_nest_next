import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class SendMessageDto {
  @IsString()
  @IsNotEmpty()
  roomId!: string;

  @IsString()
  @IsNotEmpty()
  content!: string;
}

export class CreateDmRoomDto {
  @IsString()
  @IsNotEmpty()
  targetUserId!: string;
}

export class MarkReadDto {
  @IsString()
  @IsNotEmpty()
  roomId!: string;

  @IsOptional()
  @IsString()
  lastMessageId?: string;
}
