import { Injectable } from '@nestjs/common';
import { API_DOCS_PATH } from './common/constants.js';

@Injectable()
export class AppService {
  getApiInfo(): { message: string; docs: string } {
    return { message: 'PhotoShare API', docs: `/${API_DOCS_PATH}` };
  }
}
