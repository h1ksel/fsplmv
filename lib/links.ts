import type { LinkKind } from "@/types";

export interface LinkKindInfo {
  value: LinkKind;
  label: string;
  placeholder: string;
}

export const linkKinds: LinkKindInfo[] = [
  { value: "instagram", label: "Instagram", placeholder: "https://instagram.com/назва або @назва" },
  { value: "telegram", label: "Telegram", placeholder: "https://t.me/назва або @назва" },
  { value: "youtube", label: "YouTube", placeholder: "https://youtube.com/@назва" },
  { value: "facebook", label: "Facebook", placeholder: "https://facebook.com/назва" },
  { value: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@назва або @назва" },
  { value: "discord", label: "Discord", placeholder: "https://discord.gg/код" },
  { value: "viber", label: "Viber", placeholder: "https://invite.viber.com/..." },
  { value: "website", label: "Сайт", placeholder: "https://example.com" },
  { value: "email", label: "Пошта", placeholder: "name@example.com" },
  { value: "other", label: "Інше", placeholder: "https://..." },
];

const HANDLE_HOSTS: Partial<Record<LinkKind, string>> = {
  instagram: "https://instagram.com/",
  telegram: "https://t.me/",
  tiktok: "https://tiktok.com/@",
};

const ALLOWED_PROTOCOLS = ["https:", "http:", "mailto:"];

export function safeHref(url: string): string | null {
  try {
    const parsed = new URL(url);
    return ALLOWED_PROTOCOLS.includes(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

export function normalizeLinkUrl(input: string, kind: LinkKind): string | null {
  const value = input.trim();
  if (!value) return null;

  if (kind === "email" || /^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(value)) {
    const address = value.replace(/^mailto:/i, "");
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? `mailto:${address}` : null;
  }

  const handle = /^@([A-Za-z0-9._]{2,40})$/.exec(value);
  if (handle) {
    const host = HANDLE_HOSTS[kind];
    return host ? `${host}${handle[1]}` : null;
  }

  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  return safeHref(withScheme);
}
