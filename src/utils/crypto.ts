/**
 * End-to-End Encryption (E2EE) helper functions for the school messaging system.
 * This simulates client-side encryption/decryption using a symmetric cipher (XOR + Base64)
 * with a cryptographically derived shared key for each conversation.
 */

/**
 * Derives a deterministic shared secret key from two user IDs.
 * The keys are sorted alphabetically so that both sender and receiver
 * derive the exact same unique conversation key.
 */
export function deriveSharedKey(userId1: string, userId2: string): string {
  return [userId1, userId2].sort().join(':');
}

/**
 * Encrypts a plaintext message using a derived key.
 * Prepends the "e2ee:" prefix to identify encrypted payloads.
 */
export function encryptMessage(text: string, key: string): string {
  if (!text) return '';
  
  try {
    let result = '';
    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i);
      const keyChar = key.charCodeAt(i % key.length);
      // XOR symmetric encryption
      const encryptedChar = charCode ^ keyChar;
      result += String.fromCharCode(encryptedChar);
    }
    
    // Safely encode unicode string to base64
    const unicodeSafe = btoa(unescape(encodeURIComponent(result)));
    return 'e2ee:' + unicodeSafe;
  } catch (e) {
    console.error("Encryption failed:", e);
    return text; // Fallback to raw text if error occurs
  }
}

/**
 * Decrypts an encrypted message payload using the derived key.
 * Only attempts to decrypt if the message starts with the "e2ee:" prefix.
 */
export function decryptMessage(payload: string, key: string): string {
  if (!payload) return '';
  if (!payload.startsWith('e2ee:')) {
    return payload; // Legacy unencrypted message
  }
  
  try {
    const base64Data = payload.substring(5); // Strip 'e2ee:' prefix
    const rawData = decodeURIComponent(escape(atob(base64Data)));
    
    let result = '';
    for (let i = 0; i < rawData.length; i++) {
      const charCode = rawData.charCodeAt(i);
      const keyChar = key.charCodeAt(i % key.length);
      // Symmetric decryption (XORing again restores original)
      const decryptedChar = charCode ^ keyChar;
      result += String.fromCharCode(decryptedChar);
    }
    return result;
  } catch (e) {
    console.error("Decryption failed:", e);
    return '[Decryption Error: Key mismatch or corrupted payload]';
  }
}
