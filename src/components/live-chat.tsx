import Script from "next/script";

export function LiveChat() {
  return <Script id="bquile-live-chat" strategy="afterInteractive">{`
    (function(w,d,s){
      w.BquileChat = w.BquileChat || {
        key: "wc_qnZ2DN6KYPhM78KywyTHlA",
        api: "https://api.bquile.dev",
        type: "ecommerce"
      };
      if (d.querySelector('script[data-bquile-chat-widget]')) return;
      var j = d.createElement(s);
      j.async = true;
      j.setAttribute("data-bquile-chat-widget", "true");
      j.src = "https://bquile.dev/widget/bquile-widget.js"; // The loader is served by the web host; api.bquile.dev only serves the chat API.
      d.head.appendChild(j);
    })(window, document, "script");
  `}</Script>;
}
