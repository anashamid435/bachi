import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MutationIdempotencyService } from './mutation-idempotency.service';
import { MutationKey } from './mutation-key.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([MutationKey])],
  providers: [MutationIdempotencyService],
  exports: [MutationIdempotencyService],
})
export class IdempotencyModule {}
