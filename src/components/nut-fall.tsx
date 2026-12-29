"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { imageFor, money, type Product } from "../shared/catalog";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";
import "./nut-fall.css";

/** One nut that ends up in the bowl. Places are measured in bowl widths from the middle of the bowl's rim. */
type Piece = {
  image: string;
  /** Where it hangs before it drops: x in bowl widths, y as a share of the space above the rim (1 = top edge). */
  from: [number, number];
  /** Where it comes to rest on the heap, both in bowl widths. */
  to: [number, number];
  /** Width in the air and at rest, in bowl widths. */
  size: [number, number];
  turn: [number, number];
  /** Scroll progress at which it lets go. */
  at: number;
};
const pieces: Piece[] = [
  { image: "walnut12", from: [-.33, .64], to: [-.17, -.055], size: [.235, .165], turn: [-38, 14], at: .05 },
  { image: "cashew4", from: [.22, .46], to: [.13, -.085], size: [.20, .15], turn: [60, -24], at: .11 },
  { image: "pista4", from: [-.05, .84], to: [-.03, -.125], size: [.17, .125], turn: [-70, 18], at: .17 },
  { image: "almondD", from: [.44, .80], to: [.27, -.03], size: [.15, .115], turn: [80, -52], at: .23 },
  { image: "fig1", from: [-.55, .94], to: [-.30, -.005], size: [.20, .145], turn: [-90, 12], at: .29 },
  { image: "cashew1", from: [.06, 1.14], to: [.045, -.02], size: [.20, .15], turn: [120, 8], at: .35 },
  { image: "walnut15", from: [.50, 1.22], to: [.20, -.13], size: [.22, .16], turn: [70, -16], at: .41 },
  { image: "almond2", from: [-.26, 1.34], to: [-.135, -.145], size: [.14, .105], turn: [-130, 26], at: .47 },
  { image: "pista5", from: [.31, 1.50], to: [.35, -.045], size: [.15, .11], turn: [110, 30], at: .53 },
  { image: "walnut18", from: [-.44, 1.62], to: [-.045, -.075], size: [.20, .145], turn: [-80, -8], at: .59 },
  { image: "pista7", from: [.12, 1.72], to: [.07, -.185], size: [.155, .115], turn: [150, -34], at: .65 },
];
/** Nuts that only pass by: near ones are large, soft and quick; far ones small and slow. */
type Passer = { image: string; x: number; y: number; size: number; blur: number; speed: number; turn: number; behind?: boolean };
const passers: Passer[] = [
  { image: "almondB", x: -.66, y: .30, size: .10, blur: 1.5, speed: .55, turn: 70, behind: true },
  { image: "pista8", x: .60, y: .34, size: .10, blur: 1.5, speed: .5, turn: -60, behind: true },
  { image: "cashew2", x: -.44, y: -.42, size: .11, blur: 1, speed: .7, turn: 90, behind: true },
  { image: "walnut3", x: .36, y: -.55, size: .12, blur: 1.2, speed: .65, turn: -80, behind: true },
  { image: "walnut16", x: .70, y: -.75, size: .34, blur: 5, speed: 1.75, turn: 60 },
  { image: "cashew6", x: -.74, y: -1.15, size: .30, blur: 5, speed: 1.9, turn: -75 },
];
const src = (image: string) => `/campaigns/nuts/${image}.webp`;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** How long one drop takes, as a share of the whole scroll. */
const fall = .30;

/** Nuts and dry fruits that drop into a wooden bowl as the page is scrolled, and climb out again on the way back up. */
export function NutFall({ products }: { products: Product[] }) {
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), bowl = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = root.current, frame = stage.current, dish = bowl.current;
    if (!section || !frame || !dish) return;
    const falling = [...dish.querySelectorAll<HTMLElement>("[data-piece]")], passing = [...dish.querySelectorAll<HTMLElement>("[data-passer]")];
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, above = 0, height = 0, narrow = false, edge = 0, wanted = 0, now = -1, request = 0, near = false;

    const measure = () => {
      width = dish.offsetWidth;
      height = frame.offsetHeight;
      narrow = innerWidth <= 960;
      edge = frame.offsetWidth / 2 / width;
      // Free space between the top of the stage and the rim of the bowl.
      above = dish.getBoundingClientRect().top - frame.getBoundingClientRect().top;
    };
    const read = () => {
      const box = section.getBoundingClientRect(), top = parseFloat(getComputedStyle(frame).top) || 0;
      // Begins while the section is still arriving and ends just before it leaves, so the full bowl is seen at rest.
      const lead = innerHeight * .22, travel = box.height - height + lead;
      wanted = clamp((lead - (box.top - top)) / (travel * .94));
    };
    const draw = (time: number) => {
      request = 0;
      if (!near) return;
      const still = calm.matches;
      const goal = still ? 1 : wanted;
      now = now < 0 || still ? goal : now + (goal - now) * .13;
      if (Math.abs(goal - now) < .0004) now = goal;
      falling.forEach((element, index) => {
        const piece = pieces[index], t = clamp((now - piece.at) / fall);
        // Gravity: slow to let go, quick at the end, then a small settling hop.
        const drop = t < .8 ? (t / .8) ** 2 : 1 - Math.sin((t - .8) / .2 * Math.PI) * .045 * (1 - (t - .8) / .2);
        const glide = 1 - (1 - Math.min(1, t / .8)) ** 1.6, hang = 1 - Math.min(1, t * 4);
        const sway = still ? 0 : Math.sin(time / 1500 + index * 1.7) * hang;
        // On a phone the words fill the left, so nuts come down the right edge and swing over the bowl at the end.
        const from = narrow ? edge - .14 + (index % 2) * .06 : piece.from[0], high = narrow ? .30 + index * .19 : piece.from[1], across = narrow ? drop ** 2 : glide;
        const x = (from + (piece.to[0] - from) * across) * width;
        // Before it lets go, a nut drifts down a little with the page, so nothing hangs dead still.
        const start = -(high * above) + Math.min(now, piece.at) * above * .55;
        const y = start + (piece.to[1] * width - start) * drop + sway * 7;
        const size = piece.size[0] + (piece.size[1] - piece.size[0]) * drop, turn = piece.turn[0] + (piece.turn[1] - piece.turn[0]) * glide + sway * 5;
        element.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${turn.toFixed(2)}deg) scale(${(size / piece.size[0]).toFixed(4)})`;
      });
      passing.forEach((element, index) => {
        const item = passers[index], sway = still ? 0 : Math.sin(time / 1900 + index * 2.3);
        const y = -above + (item.y + now * item.speed) * height + sway * 6;
        element.style.transform = `translate3d(${(item.x * width).toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${(item.turn * now + sway * 4 + index * 47).toFixed(2)}deg)`;
      });
      if (!still) request = requestAnimationFrame(draw);
    };
    const wake = () => { if (near && !request) request = requestAnimationFrame(draw); };
    const scroll = () => { if (near) { read(); wake(); } };
    const resize = () => { measure(); read(); wake(); };
    // Nothing runs while the section is off screen.
    const watcher = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; if (near) resize(); }, { rootMargin: "25% 0px" });
    const sizes = new ResizeObserver(resize);
    watcher.observe(section); sizes.observe(frame);
    addEventListener("scroll", scroll, { passive: true });
    calm.addEventListener("change", resize);
    // The scene appears once its bowl is there, so nuts never drop onto an empty table.
    const image = dish.querySelector<HTMLImageElement>("[data-dish]"), show = () => { section.dataset.ready = ""; };
    if (!image || image.complete && image.naturalWidth) show(); else image.addEventListener("load", show, { once: true });
    return () => { image?.removeEventListener("load", show); watcher.disconnect(); sizes.disconnect(); removeEventListener("scroll", scroll); calm.removeEventListener("change", resize); cancelAnimationFrame(request); };
  }, []);

  return <section ref={root} className="nf" aria-labelledby="nut-fall-title">
    <div ref={stage} className="nf-stage">
      <div className="container nf-inner">
        <div className="nf-copy">
          <p className="eyebrow">NUTS &amp; DRY FRUITS</p>
          <h2 id="nut-fall-title">Good things,<br/>falling into place.</h2>
          <p className="nf-lead">Cashews, almonds, walnuts, pista and figs. A handful for the lunch box, the evening tea or the sweet you make at home.</p>
          <Link className="button nf-button" href="/products?category=Dry+fruits%2C+nuts+%26+seeds#catalog">Shop nuts &amp; dry fruits <Icon name="arrow" size={16}/></Link>
          {products.length > 0 && <ul className="nf-products">{products.map(product => <li key={product.id}><Link href={`/products/${product.id}`}>
            <span className="nf-photo"><OptimizedImage src={imageFor(product)} alt="" width={64} height={64} sizes="64px" quality={75} loading="lazy"/></span>
            <span><b>{product.variety_name || product.name}</b><small>{product.pack_size} · {money(product.price)}</small></span>
          </Link></li>)}</ul>}
        </div>
        <div className="nf-scene" aria-hidden="true">
          <div ref={bowl} className="nf-bowl">
            {passers.map((item, index) => <img key={item.image} data-passer="" className={`${item.behind ? "nf-far" : "nf-near"}${item.x < 0 ? " is-left" : ""}`} src={src(item.image)} alt="" loading="lazy" decoding="async" draggable={false} style={{ width: `${item.size * 100}%`, filter: `blur(${item.blur}px)`, transform: `translate(-50%,-50%) translate(${index * 40}px,-60vh)` }}/>)}
            {/* Ready-made sizes, so the bowl never waits for the image resizer. */}
            <img data-dish="" className="nf-dish" src="/campaigns/nuts/bowl.webp" srcSet="/campaigns/nuts/bowl-small.webp 800w, /campaigns/nuts/bowl.webp 1600w" sizes="(max-width: 960px) 107vw, 812px" alt="" width={1600} height={1152} loading="lazy" decoding="async" draggable={false}/>
            {pieces.map(piece => <img key={piece.image} data-piece="" src={src(piece.image)} alt="" loading="lazy" decoding="async" draggable={false} style={{ width: `${piece.size[0] * 100}%`, transform: "translate(-50%,-60vh)" }}/>)}
          </div>
        </div>
      </div>
    </div>
  </section>;
}
