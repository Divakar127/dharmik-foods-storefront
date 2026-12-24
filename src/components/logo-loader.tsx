import { useId } from "react";
import "./logo-loader.css";

// Traced from public/brand/dharmik-logo.png, so it draws at once without a download.
const mark = "M0 0H247C292.2 -0.5 336 25.3 361.8 62.1C388.5 98.8 401 145.5 395.3 190.6C388.4 235.1 365.7 278.6 328 304.3C291.2 330.2 238.8 337.3 200.3 310.6C161.6 285.6 149.9 227.6 180.4 191.4C212.5 150.5 267 150.3 306 176.5L348.5 108C303.6 74.2 242.3 63.4 189.2 83.1C135.3 101.5 93.8 150.1 82.3 205.7C70.2 261.5 93.3 321.8 136.7 358.2C180.1 395.1 242.5 406.3 296.6 389.4C351.2 373.4 396.1 330.3 417.5 278C440.5 225 438 165.1 423 110.5C452.9 154.6 469.5 210 462.9 264C456.7 318.2 432.3 370.6 393.2 408.9C354.6 447.6 301.6 471.8 247 474.5H0Z";
const outline = "M0 0H247C292.2 -0.5 336 25.3 361.8 62.1Q378 85 386 112L423 110.5C452.9 154.6 469.5 210 462.9 264C456.7 318.2 432.3 370.6 393.2 408.9C354.6 447.6 301.6 471.8 247 474.5H0Z";
const swirl = "M328 142C280 108 200 105 155 155C105 210 115 300 175 340C240 380 330 365 380 300C415 250 420 180 408 100";

/** The Dharmik mark with a golden stream pouring through its swirl. Fades in late, so quick loads never flash it. */
export function LogoLoader({ label, className = "" }: { label: string; className?: string }) {
  const clip = useId();
  return <div className={`logo-loader ${className}`} role="status">
    <svg viewBox="-158 -153 780 780" aria-hidden="true">
      <clipPath id={clip}><path d={outline}/></clipPath>
      <rect className="logo-loader-tile" x="-158" y="-153" width="780" height="780" rx="180"/>
      <g clipPath={`url(#${clip})`}><path className="logo-loader-stream" d={swirl} pathLength={100}/></g>
      <path className="logo-loader-mark" d={mark}/>
    </svg>
    <p>{label}</p>
  </div>;
}
