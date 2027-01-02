import { useRouter, type Href } from "expo-router";
import { createContext, use, useState, type ReactNode } from "react";
import { Platform } from "react-native";

import { ConfirmSheet, type Leaving } from "./ConfirmSheet";
import type { EntryInfo } from "./entryInfo";
import { InAppBrowser, openInBrowser, type BrowserPage } from "./InAppBrowser";
import { openFirst } from "./openAddress";
import { openApp } from "./openApp";
import type { Opening } from "./opening";

type OpenerContextValue = {
  /**
   * Opens a service or a link the way `opening` says: its module, the in-app browser, or, after
   * a confirmation, an app outside the hub. `info` is what its info sheet shows. `null` opens
   * nothing.
   */
  open: (opening: Opening | null, info?: EntryInfo) => void;
};

// Without a provider, as in the tests of single components, nothing opens.
const OpenerContext = createContext<OpenerContextValue>({ open: () => {} });

type OpenerProviderProps = {
  children: ReactNode;
  /**
   * The bar of the app that the in-app browser can show at its foot, given the function that
   * leaves the browser for the page of a tab, and the service the browser shows, if any. The
   * root layout passes it, so this module does not depend on the navigation, which depends on it.
   */
  appBar?: (openTab: (href: Href) => void, serviceId: string | null) => ReactNode;
};

/** Opens services and links from every screen, and draws the browser and the confirmation. */
export function OpenerProvider({ children, appBar }: OpenerProviderProps) {
  const router = useRouter();
  const [page, setPage] = useState<BrowserPage | null>(null);
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  // A page for the in-app browser that waits for the confirmation to be gone.
  const [waiting, setWaiting] = useState<BrowserPage | null>(null);
  // A confirmation that waits for the in-app browser to be gone.
  const [leavingNext, setLeavingNext] = useState<Leaving | null>(null);

  function open(opening: Opening | null, info?: EntryInfo) {
    if (opening === null) {
      return;
    }
    switch (opening.kind) {
      case "module":
        router.navigate(opening.href);
        return;
      case "browser":
        openInBrowser(opening.url, (url) =>
          setPage({ url, info: info ?? null, serviceId: opening.serviceId ?? null }),
        );
        return;
      case "confirm":
        confirm({
          target: opening.target,
          url: opening.url,
          app: opening.app ?? null,
          info: info ?? null,
          serviceId: opening.serviceId ?? null,
        });
        return;
    }
  }

  /**
   * Asks before leaving the hub. An entry of the bar can ask it from inside the in-app browser:
   * iOS shows one `Modal` at a time, so there the browser closes and the confirmation waits for it
   * to be gone; Android shows the confirmation over the browser.
   */
  function confirm(next: Leaving) {
    if (Platform.OS === "ios" && page !== null) {
      setPage(null);
      setLeavingNext(next);
    } else {
      setLeaving(next);
    }
  }

  /**
   * Opens the site of an app in the in-app browser. iOS shows one `Modal` at a time, so there the
   * browser waits for the confirmation to be gone; Android opens it at once.
   */
  function stayHere({ url, info: entryInfo, serviceId }: Leaving) {
    setLeaving(null);
    const next = { url, info: entryInfo, serviceId };
    if (Platform.OS === "ios") {
      setWaiting(next);
    } else {
      setPage(next);
    }
  }

  /** Opens the app of the entry, or its address with whatever the phone opens it. */
  function leave({ url, app }: Leaving) {
    setLeaving(null);
    void (app === null ? openFirst([url]) : openApp(app, url));
  }

  return (
    <OpenerContext value={{ open }}>
      {children}
      <ConfirmSheet
        leaving={leaving}
        onOpen={leave}
        onOpenHere={stayHere}
        onCancel={() => setLeaving(null)}
        onDismiss={() => {
          if (waiting !== null) {
            setPage(waiting);
            setWaiting(null);
          }
        }}
      />
      <InAppBrowser
        page={page}
        onClose={() => setPage(null)}
        appBar={appBar?.((href) => {
          setPage(null);
          router.navigate(href);
        }, page?.serviceId ?? null)}
        onDismiss={() => {
          if (leavingNext !== null) {
            setLeaving(leavingNext);
            setLeavingNext(null);
          }
        }}
      />
    </OpenerContext>
  );
}

/** Opens services and links. */
export function useOpener(): OpenerContextValue {
  return use(OpenerContext);
}
