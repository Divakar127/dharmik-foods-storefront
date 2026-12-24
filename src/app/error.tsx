"use client";
import { Footer } from "../components/shell";
import { StoreProblem } from "../components/store-problem";
export default function ErrorPage({ retry }: { retry: () => void }) {
  return <><main id="main-content" className="container"><StoreProblem title="We can’t load this page right now" retry={retry}/></main><Footer/></>;
}
