export interface GiftReference {
  readonly collection: string;
  readonly number: number;
}

export type GiftInput = string | URL | GiftReference;

const LINK = /^(?:https?:\/\/)?(?:t\.me|telegram\.me)\/nft\/([^/?#]+)\/*(?:[?#].*)?$/iu;
const NUMBER = /([0-9]+)$/u;
const SEPARATOR = /(?: *[-_#] *| +)$/u;
const COLLECTION = /^[A-Za-z](?:[A-Za-z0-9 _'’-]*[A-Za-z0-9])?$/u;
const CONTROL = /[\u0000-\u001f\u007f]/u;

function invalidGift(): TypeError {
  return new TypeError("Expected a Telegram gift link, gift slug, or collection and number.");
}

function fromParts(collection: string, number: number): string {
  if (typeof collection !== "string" || collection.length > 256 ||
      !Number.isInteger(number) || number < 1 || number > 999_999_999) {
    throw invalidGift();
  }

  const name = collection.trim();
  if (!COLLECTION.test(name)) throw invalidGift();
  const key = name.toLowerCase().replace(/[^a-z0-9]/gu, "");
  if (key.length > 64) throw invalidGift();

  return `${key}-${number}`;
}

/** Returns the canonical API slug without making a network request. */
export function normalizeGiftSlug(reference: GiftInput): string {
  if (reference instanceof URL) reference = reference.href;
  if (typeof reference !== "string") {
    if (!reference || typeof reference !== "object") throw invalidGift();
    return fromParts(reference.collection, reference.number);
  }

  let value = reference.trim();
  if (value.length > 2_048 || CONTROL.test(value)) throw invalidGift();

  const encoded = LINK.exec(value)?.[1];
  if (encoded !== undefined) {
    try {
      value = decodeURIComponent(encoded);
    } catch {
      throw invalidGift();
    }
  }

  const serial = NUMBER.exec(value);
  if (!serial || serial[0].length > 9) throw invalidGift();
  const collection = value.slice(0, serial.index).replace(SEPARATOR, "");
  if (CONTROL.test(collection)) throw invalidGift();

  return fromParts(collection, Number(serial[0]));
}
