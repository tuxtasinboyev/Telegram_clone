import { ApiProperty } from '@nestjs/swagger';

export class BlockUserDto {
    @ApiProperty({
        description: "Bloklanadigan foydalanuvchi ID",
        example: "a1b2c3d4-5678-90ef-1234-567890abcdef",
    })
    blockedId: string;
}
