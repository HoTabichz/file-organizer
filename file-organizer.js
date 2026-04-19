import Scanner from './lib/scanner.js';
import DuplicateFinder from './lib/duplicates.js';
import Organizer from './lib/organizer.js';
import Cleanup from './lib/cleanup.js';

const args = process.argv.slice(2);
const command = args[0];
const targetPath = args[1];

async function main() {
  try {
    switch (command) {
      case 'scan': {
        const scanner = new Scanner();

        scanner.on('scan-start', ({ directory }) => {
          console.log(`📂 Scanning: ${directory}`);
        });

        scanner.on('scan-complete', (stats) => {
          console.log('✅ Done');
          console.log(stats);
        });

        await scanner.scan(targetPath);
        break;
      }

      case 'duplicates': {
        const finder = new DuplicateFinder();
        await finder.find(targetPath);
        break;
      }

      case 'organize': {
        const outputIndex = args.indexOf('--output');
        const outputPath = args[outputIndex + 1];

        const organizer = new Organizer();
        await organizer.organize(targetPath, outputPath);
        break;
      }

      case 'cleanup': {
        const daysIndex = args.indexOf('--older-than');
        const days = Number(args[daysIndex + 1]);
        const confirm = args.includes('--confirm');

        const cleanup = new Cleanup();
        await cleanup.run(targetPath, days, confirm);
        break;
      }

      default:
        console.log('❌ Unknown command');
    }
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.error('❌ Directory not found');
    } else if (error.code === 'EACCES') {
      console.error('❌ Permission denied');
    } else {
      console.error('❌ Error:', error.message);
    }
    process.exit(1);
  }
}

main();