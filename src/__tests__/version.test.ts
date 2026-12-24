/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';

// The release version lives in app.json. These copies have to match it:
// apple-targets syncs the embedded watch app from app.json on prebuild, but
// the standalone XcodeGen project (tests, Watch CI) and package.json don't.
const root = join(__dirname, '..', '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const app = JSON.parse(read('app.json')).expo;

function projectYml(key: string): string | undefined {
  return read('TipCalculatorWatch/project.yml').match(new RegExp(`^\\s*${key}:\\s*(\\S+)\\s*$`, 'm'))?.[1];
}

describe('version', () => {
  it('is semver in app.json', () => {
    expect(app.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('has a positive whole build number', () => {
    expect(app.ios.buildNumber).toMatch(/^[1-9]\d*$/);
  });

  // Play needs versionCode to go up with every upload, even across versions,
  // so both stores share one build number that only ever goes up.
  it('uses the same build number on Android', () => {
    expect(Number.isInteger(app.android.versionCode)).toBe(true);
    expect(app.android.versionCode).toBe(Number(app.ios.buildNumber));
  });

  it('matches package.json', () => {
    expect(JSON.parse(read('package.json')).version).toBe(app.version);
  });

  it('matches the standalone watch project', () => {
    expect(projectYml('MARKETING_VERSION')).toBe(app.version);
    expect(projectYml('CURRENT_PROJECT_VERSION')).toBe(app.ios.buildNumber);
  });

  it('has a changelog section', () => {
    expect(read('CHANGELOG.md')).toContain(`## [${app.version}]`);
  });
});

describe('store submission', () => {
  // Writes ITSAppUsesNonExemptEncryption=false into Info.plist so TestFlight
  // skips the export-compliance question. Only true while the app does no
  // encryption beyond the system's HTTPS.
  it('declares no non-exempt encryption', () => {
    expect(app.ios.config.usesNonExemptEncryption).toBe(false);
  });
});
