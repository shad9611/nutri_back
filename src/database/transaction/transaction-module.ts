import { Global, Module } from '@nestjs/common';

import { TransactionContext } from './transaction-context.service.js';
import { TransactionInterceptor } from './transaction.interceptor.js';

@Global()
@Module({
  providers: [TransactionContext, TransactionInterceptor],
  exports: [TransactionContext, TransactionInterceptor],
})
export class DatabaseModule {}
