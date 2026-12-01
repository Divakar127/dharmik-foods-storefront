"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { shopRequest, useCommerce } from "./commerce";
import { WhatsAppSignIn } from "./whatsapp-signin";
import { Icon } from "./icons";

type AuthConfig = { google_configured: boolean; whatsapp_configured: boolean };
const SignInContext = createContext<{ openSignIn: () => void }>({ openSignIn: () => {} });
export function useSignIn() { return useContext(SignInContext); }

export function SignInProvider({ children }: { children: ReactNode }) {
  const { user } = useCommerce();
  const dialog = useRef<HTMLDialogElement>(null), opener = useRef<HTMLElement | null>(null), id = useId();
  const [open, setOpen] = useState(false), [config, setConfig] = useState<AuthConfig | null>(null);
  const [configError, setConfigError] = useState(""), [attempt, setAttempt] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const openSignIn = useCallback(() => {
    opener.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : document.querySelector<HTMLElement>(".header-sign-in");
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const element = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close(); document.body.style.overflow = overflow;
      requestAnimationFrame(() => {
        const target = opener.current?.isConnected ? opener.current : document.querySelector<HTMLElement>(".header-profile-link");
        target?.focus();
      });
    };
  }, [open]);

  useEffect(() => { if (user && !user.needs_name && user.name !== "Customer" && open) close(); }, [user, open, close]);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController(); setConfig(null); setConfigError("");
    void shopRequest<AuthConfig>("auth/config", { signal: controller.signal }).then(setConfig).catch(() => {
      if (!controller.signal.aborted) setConfigError("Sign-in availability could not be checked. Please try again.");
    });
    return () => controller.abort();
  }, [open, attempt]);

  return <SignInContext.Provider value={{ openSignIn }}>{children}
    <dialog ref={dialog} className="auth-dialog" aria-labelledby={`${id}-title`} onCancel={close} onClose={close} onClick={event => {
      if (event.target instanceof Element && event.target.closest('a[href="/privacy"]')) close();
      const bounds = event.currentTarget.getBoundingClientRect();
      if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) close();
    }}>
      {open && <><button type="button" className="auth-dialog-close" aria-label="Close sign in" onClick={close}><Icon name="close" size={20}/></button>
        <WhatsAppSignIn configured={config ? config.whatsapp_configured : null} checking={!configError} titleId={`${id}-title`} onSuccess={close}/>
        {configError && <div className="auth-config-error" role="alert"><p>{configError}</p><button type="button" className="quiet-button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
        {config?.google_configured && !user?.needs_name && <div className="auth-alternative"><span>or</span><a href="/api/auth/google" className="auth-google">Continue with Google</a></div>}
      </>}
    </dialog>
  </SignInContext.Provider>;
}
