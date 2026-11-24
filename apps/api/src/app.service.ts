import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  health() {
    return { status: 'ok', service: 'barbearia-rodrigues-api', timestamp: new Date().toISOString() };
  }
}
