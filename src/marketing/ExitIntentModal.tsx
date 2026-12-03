// Exit-intent newsletter popup (docusaurus-marketing-kit), modeled on lr-website.
// Uncontrolled (in Root): opens once when the pointer leaves through the top of
// the viewport, with a cooldown after dismissal and never after a signup.
// Controlled: pass `open`/`onClose` to open it from a button instead.
import { useEffect, useRef, useState } from "react";
import { marketing } from "@site/marketing.config";
import NewsletterForm from "./NewsletterForm";
import styles from "./marketing.module.css";

const DISMISSED_KEY = `${marketing.prefix}-exit-intent-dismissed-at`;

type ExitIntentModalProps = {
  headline?: string;
  open?: boolean;
  onClose?: () => void;
};

export default function ExitIntentModal({
  headline,
  open: controlledOpen,
  onClose,
}: ExitIntentModalProps = {}) {
  const { newsletter } = marketing;
  const [internalOpen, setInternalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (
      isControlled ||
      !newsletter.exitIntent ||
      window.innerWidth < newsletter.minViewportWidth
    ) {
      return undefined;
    }
    const dismissedAt = Number(window.localStorage.getItem(DISMISSED_KEY) ?? 0);
    const cooldownMs = newsletter.cooldownDays * 24 * 60 * 60 * 1000;
    if (Date.now() - dismissedAt < cooldownMs) return undefined;

    let triggered = false;
    const handler = (event: MouseEvent) => {
      // Don't stack on top of the cookie banner.
      if (triggered || event.clientY > 0 || event.relatedTarget) return;
      if (document.querySelector("[data-consent-banner]")) return;
      triggered = true;
      setInternalOpen(true);
    };
    document.addEventListener("mouseout", handler);
    return () => document.removeEventListener("mouseout", handler);
  }, [isControlled, newsletter]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousFocus = document.activeElement;
    const modal = modalRef.current;
    modal?.querySelector<HTMLButtonElement>("button")?.focus();
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
      if (event.key === "Tab" && modal) {
        const elements = modal.querySelectorAll<HTMLElement>("button, input, a[href]");
        const first = elements[0];
        const last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("keydown", onEscape);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [isOpen]);

  function dismiss() {
    if (isControlled) {
      onClose?.();
      return;
    }
    window.localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    setInternalOpen(false);
  }

  if (!mounted || !isOpen) return null;

  return (
    <div className={styles.backdrop} role="presentation" onClick={dismiss}>
      <div
        ref={modalRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-intent-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className={styles.close}
          aria-label="Close newsletter popup"
          onClick={dismiss}
        >
          ×
        </button>
        <span className={styles.eyebrow}>{headline ?? "Before you go"}</span>
        <h2 id="exit-intent-title">{newsletter.title}</h2>
        <p>{newsletter.description}</p>
        <NewsletterForm id="ftsd-exit-intent-newsletter" />
      </div>
    </div>
  );
}
