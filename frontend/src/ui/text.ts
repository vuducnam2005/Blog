/** Keeps names like SHA-256 and RSA-2048 on one line (word joiner after the hyphen). */
export const keepCodes = (s: string) => s.replace(/\b(RSA|SHA|DES)-(?=\w)/g, '$1-\u2060');
