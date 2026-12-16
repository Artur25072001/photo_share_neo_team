import { Injectable } from '@nestjs/common';
import QRCode from 'qrcode';

@Injectable()
export class QrService {
  /**
   * QR-код для довільного URL у вигляді PNG data URL:
   * годиться і для `<img src>`, і для зберігання в базі.
   */
  toDataUrl(url: string): Promise<string> {
    return QRCode.toDataURL(url, { margin: 1, width: 300 });
  }
}