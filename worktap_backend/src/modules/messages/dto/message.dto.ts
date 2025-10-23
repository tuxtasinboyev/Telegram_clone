import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
export class CreateMessageDto {
    @IsNotEmpty()
    @IsUUID()
    chatId: string;

    @IsOptional()
    @IsString()
    contentText?: string;

    @IsOptional()
    // @IsUUID()
    replyToMessageId?: string;

    @IsOptional()
    // @IsUUID()
    forwardedFromId?: string;

}
