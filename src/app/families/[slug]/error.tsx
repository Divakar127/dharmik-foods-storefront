"use client";
import Link from "next/link";
export default function FamilyError({reset}:{reset:()=>void}){return <main id="main-content" className="container family-directory-page"><div className="family-empty" role="alert"><h1>This range is temporarily unavailable</h1><p>Please try again shortly, or explore the rest of our store.</p><button className="button" type="button" onClick={reset}>Try again</button><Link className="text-link" href="/families">All product families</Link></div></main>;}
