import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TransactionContext } from './transaction-context.service';
import { defer, from, lastValueFrom, Observable } from 'rxjs';

@Injectable()
export class TransactionInterceptor implements NestInterceptor {
  constructor(
    private readonly dataSource: DataSource,
    private readonly transactionContext: TransactionContext,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (this.transactionContext.hasTransaction()) {
      return next.handle();
    }

    return defer(() =>
      from(
        this.dataSource.transaction((manager) =>
          this.transactionContext.run(manager, () =>
            lastValueFrom(next.handle()),
          ),
        ),
      ),
    );
  }
}
