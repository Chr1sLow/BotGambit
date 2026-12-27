import type { Platform } from '@botgambit/shared';

const PE_X86_64 = 0x8664;
const ELF_X86_64 = 0x3e;
const ELF_64_BIT = 2;
/** 32-bit x86 machine numbers, for a more helpful message. */
const PE_X86 = 0x14c;
const ELF_X86 = 0x03;

const NOT_A_PROGRAM = 'This is not a Windows or Linux program.';
const NEEDS_64_BIT = 'This is a 32-bit program. Upload the 64-bit version of the engine.';
const NEEDS_X86_64 = 'This program is for a different kind of processor. Upload the x86-64 version of the engine.';

/** Tells what a file is from its header. The file name is never trusted. */
export function detectPlatform(file: Buffer): { platform: Platform } | { error: string } {
  if (file.length >= 0x40 && file.toString('latin1', 0, 2) === 'MZ') {
    const pe = file.readUInt32LE(0x3c);
    if (pe + 6 > file.length || file.toString('latin1', pe, pe + 4) !== 'PE\0\0') return { error: NOT_A_PROGRAM };
    const machine = file.readUInt16LE(pe + 4);
    if (machine === PE_X86_64) return { platform: 'windows' };
    return { error: machine === PE_X86 ? NEEDS_64_BIT : NEEDS_X86_64 };
  }

  if (file.length >= 20 && file.toString('latin1', 0, 4) === '\x7fELF') {
    const machine = file.readUInt16LE(18);
    if (file[4] === ELF_64_BIT && machine === ELF_X86_64) return { platform: 'linux' };
    return { error: machine === ELF_X86 ? NEEDS_64_BIT : NEEDS_X86_64 };
  }

  return { error: NOT_A_PROGRAM };
}
