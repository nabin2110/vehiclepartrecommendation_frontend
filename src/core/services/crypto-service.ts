import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class CryptoService {
  
  getDeviceId():string{
    const array = new Uint8Array(16);
    window.crypto.getRandomValues(array);
    return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async sha256(input: string):Promise<string>{
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const buffer = await window.crypto.subtle.digest('SHA-256',data);
    return this.bufferToHex(buffer);
  }

  private bufferToHex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
}
