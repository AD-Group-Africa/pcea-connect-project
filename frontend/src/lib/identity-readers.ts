/**
 * Frontend identity-reader abstraction (spec: IdentityReader / QRReader / NFCReader).
 *
 * The Communion domain consumes a NORMALIZED credential string - the same signed
 * MC1 Church-ID credential regardless of how it was acquired - and the backend
 * remains authoritative: verification, eligibility, duplicate and congregation
 * checks always happen server-side. NFC data alone never grants eligibility.
 *
 * Device support is DETECTED, never faked:
 *   - Web NFC exists only in Chromium browsers on Android, in a secure context.
 *   - iOS Safari has no Web NFC - a native wrapper (e.g. the Android shell in this
 *     repo gaining an NFC bridge, or a Capacitor plugin) is the documented
 *     integration boundary for those platforms.
 * Until validated against real hardware, NFC remains AMBER (device-validation
 * pending) - see docs/COMMUNION_SECURITY.md.
 */

export interface NfcSupport {
  supported: boolean;
  /** Human-readable reason when unsupported. */
  reason: string;
}

export function nfcSupport(): NfcSupport {
  if (typeof window === "undefined") {
    return { supported: false, reason: "NFC runs in the browser only." };
  }
  const w = window as unknown as { NDEFReader?: unknown };
  if (typeof w.NDEFReader !== "function") {
    return {
      supported: false,
      reason:
        "Web NFC is unavailable in this browser - it requires Chrome on Android. iOS Safari does not support Web NFC.",
    };
  }
  if (!window.isSecureContext) {
    return { supported: false, reason: "Web NFC requires a secure context (HTTPS or localhost)." };
  }
  return { supported: true, reason: "" };
}

interface NdefReadingEvent {
  records?: Array<{ recordType: string; getText?: () => string }>;
}

interface NdefReaderLike {
  scan: (options?: { signal?: AbortSignal }) => Promise<void>;
  onreadingerror?: ((error: unknown) => void) | null;
  onreading: ((event: NdefReadingEvent) => void) | null;
}

/**
 * Reads a signed MC1 Church-ID credential from an NFC tag (NDEF text record).
 * The tag must carry the SAME signed credential as the printed QR - never raw
 * member UUIDs or personal data. Resolves the credential string for the caller
 * to submit to the backend; rejects honestly when nothing valid is read.
 */
export function readNfcCredential(timeoutMs = 20000): Promise<string> {
  return new Promise((resolve, reject) => {
    const support = nfcSupport();
    if (!support.supported) {
      reject(new Error(support.reason));
      return;
    }
    const NDEFReaderCtor = (window as unknown as { NDEFReader: new () => NdefReaderLike }).NDEFReader;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
      reject(new Error("NFC read timed out - hold the card steady against the reader and try again."));
    }, timeoutMs);
    const finish = () => clearTimeout(timer);

    const reader = new NDEFReaderCtor();
    reader.onreading = (event) => {
      finish();
      for (const record of event.records ?? []) {
        try {
          const text = typeof record.getText === "function" ? record.getText() : "";
          if (typeof text === "string" && text.trim().startsWith("MC1.")) {
            resolve(text.trim());
            return;
          }
        } catch {
          /* unreadable record - keep looking through the rest */
        }
      }
      reject(new Error("The NFC tag does not carry a signed Church-ID credential (MC1)."));
    };
    reader.onreadingerror = () => {
      finish();
      reject(new Error("NFC read failed - try holding the card steady against the reader."));
    };
    reader.scan({ signal: controller.signal }).catch((error: unknown) => {
      finish();
      reject(new Error(`NFC scan could not start: ${error instanceof Error ? error.message : "unknown error"}`));
    });
  });
}
