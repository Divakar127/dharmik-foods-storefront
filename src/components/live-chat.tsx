import Script from "next/script";

export function LiveChat() {
  return <Script id="bquile-live-chat" strategy="afterInteractive">{`
    (function(w,d,s){
      w.BquileChat = w.BquileChat || {
        key: "wc_qnZ2DN6KYPhM78KywyTHlA",
        api: "https://bquile-api-new-dchubvfjhxdwatgr.southeastasia-01.azurewebsites.net",
        type: "ecommerce"
      };
      if (d.querySelector('script[data-bquile-chat-widget]')) return;
      var j = d.createElement(s);
      j.async = true;
      j.setAttribute("data-bquile-chat-widget", "true");
      j.src = "https://bquile-front-new-dub8atccamfsd6eu.southeastasia-01.azurewebsites.net/widget/bquile-widget.js";
      d.head.appendChild(j);
    })(window, document, "script");
  `}</Script>;
}
