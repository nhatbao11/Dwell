const fingerprints = new WeakMap<File, Promise<string>>();

/** Reuse the hash from file selection; entries disappear when the File is released. */
export function mediaFingerprint(file: File): Promise<string> {
  const existing = fingerprints.get(file);
  if (existing) return existing;
  const pending = file
    .arrayBuffer()
    .then((bytes) => crypto.subtle.digest('SHA-256', bytes))
    .then((hash) =>
      Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join(''),
    )
    .catch((error) => {
      fingerprints.delete(file);
      throw error;
    });
  fingerprints.set(file, pending);
  return pending;
}
