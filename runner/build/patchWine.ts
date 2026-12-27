// Run while building the runner image: node patchWine.ts <path to Wine's kernel32.dll>
//
// Wine 10 and 11 leave GetNumaProcessorNodeEx unimplemented, and Stockfish 18 and later crash at
// startup without it. This replaces that placeholder with a call to the older GetNumaProcessorNode,
// which Wine does implement. Delete this once Wine implements the function itself.
import { readFileSync, writeFileSync } from 'node:fs';

/** The placeholder: SetLastError(ERROR_CALL_NOT_IMPLEMENTED); return FALSE; then padding. */
const PLACEHOLDER = Buffer.from('65488b042530000000c740687800000031c0c390909090909090909090909090', 'hex');

const path = process.argv[2];
if (!path) throw new Error('Give the path to kernel32.dll.');
const dll = readFileSync(path);

const pe = dll.readUInt32LE(0x3c);
const optionalHeader = pe + 24;
const sectionTable = optionalHeader + dll.readUInt16LE(pe + 20);
const sections = Array.from({ length: dll.readUInt16LE(pe + 6) }, (_, index) => {
  const at = sectionTable + index * 40;
  return { address: dll.readUInt32LE(at + 12), size: dll.readUInt32LE(at + 16), offset: dll.readUInt32LE(at + 20) };
});

/** Turns an address in memory into a position in the file. */
function toOffset(address: number): number {
  const section = sections.find((item) => address >= item.address && address < item.address + item.size);
  if (!section) throw new Error(`Address ${address} is outside the file.`);
  return address - section.address + section.offset;
}

const exportTable = toOffset(dll.readUInt32LE(optionalHeader + 112));
const nameCount = dll.readUInt32LE(exportTable + 24);
const functions = toOffset(dll.readUInt32LE(exportTable + 28));
const names = toOffset(dll.readUInt32LE(exportTable + 32));
const ordinals = toOffset(dll.readUInt32LE(exportTable + 36));

function findFunction(name: string): number {
  for (let index = 0; index < nameCount; index++) {
    const at = toOffset(dll.readUInt32LE(names + index * 4));
    if (dll.toString('latin1', at, dll.indexOf(0, at)) === name) {
      return dll.readUInt32LE(functions + dll.readUInt16LE(ordinals + index * 2) * 4);
    }
  }
  throw new Error(`${name} is missing from kernel32.dll.`);
}

const target = findFunction('GetNumaProcessorNodeEx');
const offset = toOffset(target);
if (!dll.subarray(offset, offset + PLACEHOLDER.length).equals(PLACEHOLDER)) {
  throw new Error('GetNumaProcessorNodeEx is not the placeholder this patch expects. If this Wine implements it, remove the patch.');
}

// BOOL GetNumaProcessorNodeEx(PROCESSOR_NUMBER *processor, USHORT *node)
const code = Buffer.from([
  ...[0x66, 0xc7, 0x02, 0x00, 0x00], // mov word [rdx], 0        clears both bytes of *node
  ...[0x0f, 0xb6, 0x49, 0x02], //       movzx ecx, byte [rcx+2]  processor->Number
  ...[0xe9, 0, 0, 0, 0], //             jmp GetNumaProcessorNode writes the low byte and returns
]);
code.writeInt32LE(findFunction('GetNumaProcessorNode') - (target + code.length), code.length - 4);
code.copy(dll, offset);
writeFileSync(path, dll);
console.log('Patched GetNumaProcessorNodeEx.');
