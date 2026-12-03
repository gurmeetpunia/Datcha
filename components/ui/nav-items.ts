import { Heart, MessageCircle, Settings, Sparkles, User, Users } from "lucide-react";
import type { MessageKey } from "@/lib/i18n";

export type NavItem = {
  href: "/discover" | "/likes" | "/matches" | "/chats" | "/me" | "/settings";
  labelKey: MessageKey;
  icon: typeof Heart;
};

/** Primary destinations, shared by BottomNav and SideNav. */
export const primaryNav: NavItem[] = [
  { href: "/discover", labelKey: "nav.discover", icon: Sparkles },
  { href: "/likes", labelKey: "nav.likes", icon: Heart },
  { href: "/matches", labelKey: "nav.matches", icon: Users },
  { href: "/chats", labelKey: "nav.chats", icon: MessageCircle },
  { href: "/me", labelKey: "nav.me", icon: User },
];

export const secondaryNav: NavItem[] = [{ href: "/settings", labelKey: "nav.settings", icon: Settings }];

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
