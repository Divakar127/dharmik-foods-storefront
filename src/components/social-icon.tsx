import type { siteInfo } from "../shared/site-info";

type Name = (typeof siteInfo.socialProfiles)[number]["label"];

/** Round icon in the brand's own colours with a white mark. */
export function SocialIcon({ name, size = 40 }: { name: Name; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">{marks[name]}</svg>;
}

const marks: Record<Name, React.ReactNode> = {
  Instagram: <>
    <defs><radialGradient id="social-instagram" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(13 52) scale(50)">
      <stop offset="0" stopColor="#ffdd55"/><stop offset=".12" stopColor="#ffdd55"/><stop offset=".48" stopColor="#ff543e"/><stop offset=".8" stopColor="#c837ab"/><stop offset="1" stopColor="#7a3fd0"/>
    </radialGradient></defs>
    <circle cx="24" cy="24" r="24" fill="url(#social-instagram)"/>
    <g fill="none" stroke="#fff" strokeWidth="2.6"><rect x="13" y="13" width="22" height="22" rx="6.5"/><circle cx="24" cy="24" r="5.2"/></g>
    <circle cx="30.3" cy="17.7" r="1.5" fill="#fff"/>
  </>,
  WhatsApp: <>
    <circle cx="24" cy="24" r="24" fill="#25d366"/>
    <path transform="translate(11.5 11.5) scale(1.04)" fill="#fff" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </>,
  Facebook: <>
    <circle cx="24" cy="24" r="24" fill="#1877f2"/>
    <path clipPath="circle(24px at 24px 24px)" fill="#fff" d="M26.7 48V29.800h6.100l1.2-7.100h-7.300v-4.600c0-2 1-3.9 4.1-3.900h3.200V8.200s-2.9-.5-5.6-.5c-5.7 0-9.4 3.5-9.4 9.700v5.300h-6.300v7.100H19V48z"/>
  </>,
};
