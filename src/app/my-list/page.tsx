import { StallListPage } from "../../components/stall-list";
import { Footer } from "../../components/shell";
export const metadata = { title: "My stall list | Dharmik Foods", robots: { index: false } };
export default function Page() {
  return <><main id="main-content" className="scan-page"><div className="container"><StallListPage/></div></main><Footer/></>;
}
