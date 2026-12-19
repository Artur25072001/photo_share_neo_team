import { QrService } from './qr.service.js';

describe('QrService', () => {
  it('генерує PNG data URL, у який закодовано посилання', async () => {
    const service = new QrService();

    const dataUrl = await service.toDataUrl(
      'https://res.example.com/w_200/photo_share/abc.jpg',
    );

    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  });

  it('для різних посилань QR-коди різні', async () => {
    const service = new QrService();

    const first = await service.toDataUrl('https://res.example.com/thumb');
    const second = await service.toDataUrl('https://res.example.com/card');

    expect(first).not.toBe(second);
  });
});