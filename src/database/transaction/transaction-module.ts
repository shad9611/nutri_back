import { Global, Module } from '@nestjs/common';

import { TransactionContext } from './transaction-context.service';
import { TransactionInterceptor } from './transaction.interceptor';

@Global()
@Module({
  providers: [TransactionContext, TransactionInterceptor],
  exports: [TransactionContext, TransactionInterceptor],
})
export class DatabaseModule {}
