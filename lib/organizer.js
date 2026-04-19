import { EventEmitter } from 'events';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';

const categories = {
  Documents: ['.pdf', '.docx', '.doc', '.txt', '.md', '.xlsx', '.pptx'],
  Images: ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.bmp'],
  Archives: ['.zip', '.rar', '.tar', '.gz', '.7z'],
  Code: ['.js', '.py', '.java', '.cpp', '.html', '.css', '.json'],
  Videos: ['.mp4', '.avi', '.mkv', '.mov', '.webm'],
  Other: []
};

export default class Organizer extends EventEmitter {
  async organize(source, target) {
    const files = await this.getFiles(source);

    for (const category of Object.keys(categories)) {
      await fs.mkdir(path.join(target, category), { recursive: true });
    }

    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      const category = this.getCategory(ext);

      const fileName = path.basename(file);
      let destPath = path.join(target, category, fileName);

      destPath = await this.getUniquePath(destPath);

      const stats = await fs.stat(file);

      this.emit('copy-start', { file });

      if (stats.size < 10 * 1024 * 1024) {
        await fs.copyFile(file, destPath);
      } else {
        await pipeline(
          fsSync.createReadStream(file),
          fsSync.createWriteStream(destPath)
        );
      }

      this.emit('copy-complete', { file });
    }
  }

  getCategory(ext) {
    for (const [category, extensions] of Object.entries(categories)) {
      if (extensions.includes(ext)) {
        return category;
      }
    }
    return 'Other';
  }

  async getUniquePath(filePath) {
    let counter = 1;
    let newPath = filePath;

    while (true) {
      try {
        await fs.access(newPath);

        const ext = path.extname(filePath);
        const name = path.basename(filePath, ext);
        const dir = path.dirname(filePath);

        newPath = path.join(dir, `${name}(${counter})${ext}`);
        counter++;
      } catch {
        return newPath;
      }
    }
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