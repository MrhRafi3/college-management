import { Injectable } from '@nestjs/common';
import { Algorithm, hash, verify } from '@node-rs/argon2';

@Injectable()
export class PasswordHasherService {
  async hashPassword(plainText: string): Promise<string> {
    return hash(plainText, {
      algorithm: Algorithm.Argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
  }

  async verifyPassword(encodedHash: string, plainText: string): Promise<boolean> {
    try {
      return await verify(encodedHash, plainText);
    } catch {
      return false;
    }
  }
}
