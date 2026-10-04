import { UseInterceptors } from '@nestjs/common';
import { TransactionInterceptor } from './transaction.interceptor';

export const Transactional = () => UseInterceptors(TransactionInterceptor);
