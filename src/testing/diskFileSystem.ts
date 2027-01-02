/// <reference types="node" />
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/**
 * Stands in for expo-file-system in tests, on real files in a temporary
 * folder. Covers only the calls savedReceipts makes.
 */
export const root = fs.mkdtempSync(path.join(os.tmpdir(), 'receipts-test-'));

const toPath = (part: string | Entry) =>
  (typeof part === 'string' ? part : part.uri).replace(/^file:\/\//, '');

class Entry {
  uri: string;
  constructor(...parts: (string | Entry)[]) {
    this.uri = `file://${path.join(...parts.map(toPath))}`;
  }
  get path() {
    return toPath(this);
  }
  get name() {
    return path.basename(this.path);
  }
  get exists() {
    return fs.existsSync(this.path);
  }
  delete() {
    fs.rmSync(this.path, { recursive: true });
  }
}

export class File extends Entry {
  textSync() {
    return fs.readFileSync(this.path, 'utf8');
  }
  writeSync(text: string) {
    fs.writeFileSync(this.path, text);
  }
  moveSync(to: File, { overwrite = false } = {}) {
    if (to.exists && !overwrite) throw new Error('Destination exists');
    fs.renameSync(this.path, to.path);
  }
}

export class Directory extends Entry {
  create({ intermediates = false } = {}) {
    fs.mkdirSync(this.path, { recursive: intermediates });
  }
  list(): (File | Directory)[] {
    return fs
      .readdirSync(this.path, { withFileTypes: true })
      .map((entry) => new (entry.isDirectory() ? Directory : File)(this, entry.name));
  }
}

export const Paths = {
  document: new Directory(root, 'Documents'),
  cache: new Directory(root, 'Caches'),
};
