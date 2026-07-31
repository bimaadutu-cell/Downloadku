/* ============================================================
   DownloadKu — Brand Icon Set (inline SVG, gaya minimalis)
   Developed by BimzOfficial
   ============================================================ */
import type { ReactElement, ReactNode } from "react";
import {
  AtSign,
  AudioLines,
  Box,
  Citrus,
  Clapperboard,
  Ghost,
  Heart,
  Music2,
  Pin,
  Play,
  Popcorn,
  Send,
  Sparkles,
  MessageSquare,
  Scissors,
  Tv,
  Globe,
  type LucideIcon,
} from "lucide-react";

export interface IconProps {
  size?: number;
  className?: string;
}
export type IconCmp = (p: IconProps) => ReactElement;

const svg = (children: ReactNode, fill = false): IconCmp =>
  function Brand({ size = 14, className }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={fill ? "currentColor" : "none"}
        stroke={fill ? "none" : "currentColor"}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden
      >
        {children}
      </svg>
    );
  };

const YouTubeIcon = svg(
  <>
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" />
  </>
);

const InstagramIcon = svg(
  <>
    <rect width="18" height="18" x="3" y="3" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </>
);

const FacebookIcon = svg(
  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
);

const XBrandIcon = svg(<path d="M4.5 4.5l15 15M19.5 4.5l-15 15" />);

const TwitchIcon = svg(
  <>
    <path d="M21 2H3v16h5v4l4-4h5l4-4V2z" />
    <path d="M11 11V7" />
    <path d="M16 11V7" />
  </>
);

const wrap = (Icon: LucideIcon): IconCmp =>
  function Wrapped({ size = 14, className }: IconProps) {
    return <Icon size={size} className={className} strokeWidth={1.9} />;
  };

const BRAND_MAP: Record<string, IconCmp> = {
  youtube: YouTubeIcon,
  ytmusic: wrap(Music2),
  tiktok: wrap(Music2),
  instagram: InstagramIcon,
  facebook: FacebookIcon,
  twitter: XBrandIcon,
  threads: wrap(AtSign),
  reddit: wrap(MessageSquare),
  pinterest: wrap(Pin),
  snapchat: wrap(Ghost),
  vimeo: wrap(Play),
  dailymotion: wrap(Clapperboard),
  soundcloud: wrap(AudioLines),
  bilibili: wrap(Tv),
  twitch: TwitchIcon,
  telegram: wrap(Send),
  terabox: wrap(Box),
  capcut: wrap(Scissors),
  likee: wrap(Heart),
  lemon8: wrap(Citrus),
  snackvideo: wrap(Popcorn),
  kwai: wrap(Sparkles),
};

export const brandIcon = (id: string): IconCmp => BRAND_MAP[id] ?? wrap(Globe);
