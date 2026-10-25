import {
  Facebook,
  Globe,
  Instagram,
  Link2,
  Mail,
  MessageCircle,
  Music2,
  Send,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import type { LinkKind } from "@/types";

const icons: Record<LinkKind, LucideIcon> = {
  instagram: Instagram,
  telegram: Send,
  youtube: Youtube,
  facebook: Facebook,
  tiktok: Music2,
  discord: MessageCircle,
  viber: MessageCircle,
  website: Globe,
  email: Mail,
  other: Link2,
};

export default function SocialIcon({ kind, size = 18 }: { kind: LinkKind; size?: number }) {
  const Icon = icons[kind] ?? Link2;
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />;
}
