const INDIC_BLOCK_BASES = [
  0x0900, // Devanagari (Hindi / Marathi)
  0x0980, // Bengali
  0x0a00, // Gurmukhi (Punjabi)
  0x0a80, // Gujarati
  0x0b80, // Tamil
  0x0c00, // Telugu
  0x0c80, // Kannada
  0x0d00, // Malayalam
] as const;

const INDEPENDENT_VOWELS: Record<number, string> = {
  0x05: 'a',
  0x06: 'aa',
  0x07: 'i',
  0x08: 'ee',
  0x09: 'u',
  0x0a: 'oo',
  0x0b: 'ri',
  0x0d: 'e',
  0x0e: 'e',
  0x0f: 'e',
  0x10: 'ai',
  0x11: 'o',
  0x12: 'o',
  0x13: 'o',
  0x14: 'au',
};

const CONSONANTS: Record<number, string> = {
  0x15: 'k',
  0x16: 'kh',
  0x17: 'g',
  0x18: 'gh',
  0x19: 'ng',
  0x1a: 'ch',
  0x1b: 'chh',
  0x1c: 'j',
  0x1d: 'jh',
  0x1e: 'ny',
  0x1f: 't',
  0x20: 'th',
  0x21: 'd',
  0x22: 'dh',
  0x23: 'n',
  0x24: 't',
  0x25: 'th',
  0x26: 'd',
  0x27: 'dh',
  0x28: 'n',
  0x29: 'n',
  0x2a: 'p',
  0x2b: 'ph',
  0x2c: 'b',
  0x2d: 'bh',
  0x2e: 'm',
  0x2f: 'y',
  0x30: 'r',
  0x31: 'r',
  0x32: 'l',
  0x33: 'l',
  0x34: 'l',
  0x35: 'v',
  0x36: 'sh',
  0x37: 'sh',
  0x38: 's',
  0x39: 'h',
};

const VOWEL_SIGNS: Record<number, string> = {
  0x3e: 'aa',
  0x3f: 'i',
  0x40: 'ee',
  0x41: 'u',
  0x42: 'oo',
  0x43: 'ri',
  0x45: 'e',
  0x46: 'e',
  0x47: 'e',
  0x48: 'ai',
  0x49: 'o',
  0x4a: 'o',
  0x4b: 'o',
  0x4c: 'au',
};

function findBlockOffset(charCode: number): { base: number; offset: number } | null {
  for (const base of INDIC_BLOCK_BASES) {
    if (charCode >= base && charCode <= base + 0x7f) {
      return { base, offset: charCode - base };
    }
  }
  return null;
}

export function hasIndicScript(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    if (findBlockOffset(text.charCodeAt(i))) return true;
  }
  return false;
}

/**
 * Converts Indic Unicode text (Gujarati, Marathi, Hindi, Tamil, Telugu, Bengali,
 * Kannada, Malayalam, Punjabi) into readable phonetic Latin so browsers lacking a
 * native regional OS speech synthesis voice can still speak it aloud cleanly.
 */
export function transliterateIndicToLatin(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const info = findBlockOffset(code);
    if (!info) {
      out += text[i];
      continue;
    }

    const { offset } = info;
    if (offset >= 0x66 && offset <= 0x6f) {
      out += String(offset - 0x66);
      continue;
    }
    if (offset === 0x02 || offset === 0x01) {
      out += 'n';
      continue;
    }
    if (offset === 0x03) {
      out += 'h';
      continue;
    }
    if (offset === 0x64 || offset === 0x65) {
      out += '.';
      continue;
    }
    if (INDEPENDENT_VOWELS[offset]) {
      out += INDEPENDENT_VOWELS[offset];
      continue;
    }
    const cons = CONSONANTS[offset];
    if (cons) {
      out += cons;
      const nextInfo = i + 1 < text.length ? findBlockOffset(text.charCodeAt(i + 1)) : null;
      const nextOffset = nextInfo?.offset;
      const hasExplicitSign =
        nextOffset === 0x4d ||
        (nextOffset !== undefined && VOWEL_SIGNS[nextOffset] !== undefined) ||
        nextOffset === 0x3c;
      const isWordEnd = !nextInfo || nextOffset === 0x64 || nextOffset === 0x65;
      if (!hasExplicitSign && !isWordEnd) {
        out += 'a';
      }
      continue;
    }
    if (VOWEL_SIGNS[offset]) {
      out += VOWEL_SIGNS[offset];
      continue;
    }
    // Virama (0x4d), nukta (0x3c), etc.: intentionally emit nothing
  }
  return out.replace(/\s+/g, ' ').trim();
}
