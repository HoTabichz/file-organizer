import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';

export default class Scanner extends EventEmitter {
  async scan(directory) {
    this.emit('scan-start', { directory });

    const files = await this.getFiles(directory);

    let totalSize = 0;
    const byType = {};
    let oldestFile = null;

    for (const file of files) {
      const stats = await fs.stat(file);

      if (!stats.isFile()) continue;

      const ext = path.extname(file) || 'other';
      const size = stats.size;

      totalSize += size;

      if (!byType[ext]) {
        byType[ext] = { count: 0, size: 0 };
      }

      byType[ext].count++;
      byType[ext].size += size;

      if (!oldestFile || stats.mtime < oldestFile.mtime) {
        oldestFile = { path: file, mtime: stats.mtime };
      }

      this.emit('file-found', { file });
    }

    this.emit('scan-complete', {
      totalFiles: files.length,
      totalSize,
      byType,
      oldestFile
    });
  }

  async getFiles(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });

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