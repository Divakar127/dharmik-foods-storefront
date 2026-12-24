"use client";
import { Footer } from "../../../components/shell";
import { StoreProblem } from "../../../components/store-problem";
export default function FamilyError({ retry }: { retry: () => void }) {
  return <><main id="main-content" className="container"><StoreProblem title="We can’t load this range right now" retry={retry}/></main><Footer/></>;
}
