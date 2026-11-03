import { Injectable } from "@nestjs/common";
import { randomBytes } from "node:crypto";
import * as argon2 from "argon2";

@Injectable()
export class PasswordService {
  private dummyHash?: Promise<string>;

  async verify(password: string, storedHash?: string): Promise<boolean> {
    // Unknown accounts still perform a real password verification.
    this.dummyHash ??= this.hash(randomBytes(32).toString("hex"));
    const hash = storedHash ?? (await this.dummyHash);
    const matches = await argon2.verify(hash, password);
    return storedHash !== undefined && matches;
  }

  hash(password: string): Promise<string> {
    // Argon2 generates a random salt for each call; never trim the password.
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
  }
}
