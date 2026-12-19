import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('повертає опис API та посилання на документацію', () => {
      expect(appController.getApiInfo()).toEqual({
        message: 'PhotoShare API',
        docs: '/api/docs',
      });
    });
  });
});
