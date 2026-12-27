import { describe, expect, it } from 'vitest';
import { detectPlatform } from './detectPlatform.ts';

function windowsExe(machine: number, peOffset = 0x80): Buffer {
  const file = Buffer.alloc(peOffset + 24);
  file.write('MZ', 0, 'latin1');
  file.writeUInt32LE(peOffset, 0x3c);
  file.write('PE\0\0', peOffset, 'latin1');
  file.writeUInt16LE(machine, peOffset + 4);
  return file;
}

function linuxElf(bits: 1 | 2, machine: number): Buffer {
  const file = Buffer.alloc(64);
  file.write('\x7fELF', 0, 'latin1');
  file[4] = bits;
  file[5] = 1;
  file.writeUInt16LE(machine, 18);
  return file;
}

describe('detectPlatform', () => {
  it('recognises a 64-bit Windows program', () => {
    expect(detectPlatform(windowsExe(0x8664))).toEqual({ platform: 'windows' });
  });

  it('recognises a 64-bit Linux program', () => {
    expect(detectPlatform(linuxElf(2, 0x3e))).toEqual({ platform: 'linux' });
  });

  it('explains that 32-bit programs are not supported', () => {
    expect(detectPlatform(windowsExe(0x14c))).toEqual({ error: expect.stringMatching(/64-bit/) });
    expect(detectPlatform(linuxElf(1, 0x03))).toEqual({ error: expect.stringMatching(/64-bit/) });
  });

  it('explains that ARM programs are not supported', () => {
    expect(detectPlatform(windowsExe(0xaa64))).toEqual({ error: expect.stringMatching(/x86-64/) });
    expect(detectPlatform(linuxElf(2, 0xb7))).toEqual({ error: expect.stringMatching(/x86-64/) });
  });

  it.each([
    ['an empty file', Buffer.alloc(0)],
    ['a text file', Buffer.from('#!/bin/sh\nrm -rf /\n')],
    ['a truncated exe', Buffer.from('MZ')],
    ['an exe whose header points past the end', windowsExe(0x8664).subarray(0, 0x70)],
  ])('rejects %s', (_name, file) => {
    expect(detectPlatform(file)).toEqual({ error: expect.stringMatching(/not a Windows or Linux program/) });
  });
});
