import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';

export default class Cleanup extends EventEmitter {
  async run(directory, days, confirm) {
    const files = await this.getFiles(directory);

    const toDelete = [];

    for (const file of files) {
      const stats = await fs.stat(file);
      if (!stats.isFile()) continue;

      const ageMs = Date.now() - stats.mtime.getTime();
      const ageDays = ageMs / (1000 * 60 * 60 * 24);

      if (ageDays > days) {
        toDelete.push(file);
        this.emit('file-found', { file });
      }
    }

    console.log(`Found ${toDelete.length} files to delete`);

    if (!confirm) {
      console.log('DRY RUN: no files deleted');
      return;
    }

    for (const file of toDelete) {
      try {
        await fs.unlink(file);
        this.emit('file-deleted', { file });
      } catch (error) {
        this.emit('delete-error', { file, error });
      }
    }

    this.emit('cleanup-complete', { count: toDelete.length });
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