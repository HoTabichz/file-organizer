import { EventEmitter } from 'events';
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import fsPromises from 'fs/promises';

export default class DuplicateFinder extends EventEmitter {
  async find(directory) {
    const files = await this.getFiles(directory);

    const map = new Map();

    for (const file of files) {
      const hash = await this.calculateHash(file);

      if (!map.has(hash)) {
        map.set(hash, []);
      }

      map.get(hash).push(file);
    }

    for (const [hash, group] of map.entries()) {
      if (group.length > 1) {
        console.log('\nDuplicate group:');
        console.log(hash);
        console.log(group);
      }
    }
  }

  calculateHash(filePath) {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);

      stream.on('data', (chunk) => hash.update(chunk));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  async getFiles(dir) {
    const entries = await fsPromises.readdir(dir, { withFileTypes: true });

    let files = [];

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        files = files.concat(await this.getFiles(fullPath));
      } else {
        files.push(fullPath);
      }
    }

    return files;
  }
}