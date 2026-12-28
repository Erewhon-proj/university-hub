import { useSettings } from "./settings/SettingsContext";
import type { AccessLevel, Language, ThemeChoice } from "./settings/settings";

type LevelTexts = {
  /** The short name, in the profile header and its bar. */
  short: string;
  /** The full name, in the access sheet. */
  name: string;
  description: string;
};

// Italian is written first, and its shape is the type of every language: TypeScript then
// refuses an English text with a missing or extra key.
const it = {
  tabs: {
    home: "Home",
    services: "Servizi",
    news: "News",
    maps: "Mappe",
    booklet: "Libretto",
  },
  dataSource: {
    demo: "demo",
    error: "Impossibile caricare i dati. Controlla la connessione o l'indirizzo del backend.",
    retry: "Riprova",
  },
  common: {
    back: "Indietro",
  },
  profile: {
    open: "Profilo",
    noUniversity: "Nessun ateneo scelto",
    signIn: "Accedi",
    manageAccount: "Gestisci l'account",
    appearance: "Aspetto",
    themes: {
      automatic: "Automatico",
      mattina: "Mattina",
      notte: "Notte",
    } satisfies Record<ThemeChoice, string>,
    language: "Lingua",
    // Each language is written in its own language, whatever the interface language.
    languageNames: { it: "Italiano", en: "English" } satisfies Record<Language, string>,
    yourApp: "La tua app",
    myUniversity: "Il mio ateneo",
    backend: {
      title: "Backend",
      hint: "Indirizzo del computer su cui gira il backend.",
      label: "Indirizzo del backend",
      save: "Salva",
      saved: "Salvato",
      invalid: "Scrivi un indirizzo, per esempio 192.168.1.5:8000.",
    },
    levels: {
      guest: {
        short: "Ospite",
        name: "Ospite",
        description: "News, mappe, link e libretto. Non serve accedere.",
      },
      verified: {
        short: "Verificato",
        name: "Verificato dalla community",
        description:
          "Dimostri di essere uno studente con un codice inviato all'email istituzionale.",
      },
      official: {
        short: "Ufficiale",
        name: "Ufficiale dell'ateneo",
        description: "Carriera ed esami. Serve un accordo con l'università.",
      },
    } satisfies Record<AccessLevel, LevelTexts>,
    access: {
      title: "Accedi",
      current: "Attuale",
      notActive: "Non attivo",
      verifyWithEmail: "Verificati con l'email",
      continueAsGuest: "Continua come ospite",
      signOut: "Esci",
      close: "Chiudi",
      verifyTitle: "Pagina di accesso",
      verifyText: "Simulazione: non viene inviato nulla.",
      simulate: "Simula la verifica",
      cancel: "Annulla",
    },
  },
  cover: {
    title: "Copertina",
    change: "Cambia copertina",
    choose: "Scegli un'immagine",
    own: "La tua immagine",
    failed: "Non è stato possibile usare questa immagine.",
    done: "Fatto",
    names: { neutral: "Neutra", hills: "Colline", city: "Città", sea: "Mare" },
  },
};

/** The shape of the texts of one language. */
export type Texts = typeof it;

const en: Texts = {
  tabs: {
    home: "Home",
    services: "Services",
    news: "News",
    maps: "Maps",
    booklet: "Booklet",
  },
  dataSource: {
    demo: "demo",
    error: "Could not load the data. Check the connection or the backend address.",
    retry: "Retry",
  },
  common: {
    back: "Back",
  },
  profile: {
    open: "Profile",
    noUniversity: "No university chosen",
    signIn: "Sign in",
    manageAccount: "Manage the account",
    appearance: "Appearance",
    themes: {
      automatic: "Automatic",
      mattina: "Mattina",
      notte: "Notte",
    },
    language: "Language",
    languageNames: { it: "Italiano", en: "English" },
    yourApp: "Your app",
    myUniversity: "My university",
    backend: {
      title: "Backend",
      hint: "Address of the computer that runs the backend.",
      label: "Backend address",
      save: "Save",
      saved: "Saved",
      invalid: "Write an address, for example 192.168.1.5:8000.",
    },
    levels: {
      guest: {
        short: "Guest",
        name: "Guest",
        description: "News, maps, links and booklet. No sign-in needed.",
      },
      verified: {
        short: "Verified",
        name: "Verified by the community",
        description: "You prove you are a student with a code sent to your university email.",
      },
      official: {
        short: "Official",
        name: "Official university account",
        description: "Career and exams. It needs an agreement with the university.",
      },
    },
    access: {
      title: "Sign in",
      current: "Current",
      notActive: "Not active",
      verifyWithEmail: "Verify with your email",
      continueAsGuest: "Continue as guest",
      signOut: "Sign out",
      close: "Close",
      verifyTitle: "Sign-in page",
      verifyText: "Simulation: nothing is sent.",
      simulate: "Simulate the verification",
      cancel: "Cancel",
    },
  },
  cover: {
    title: "Cover",
    change: "Change cover",
    choose: "Choose an image",
    own: "Your image",
    failed: "This image could not be used.",
    done: "Done",
    names: { neutral: "Neutral", hills: "Hills", city: "City", sea: "Sea" },
  },
};

/** Every text shown in the interface, in each language. */
export const texts: Record<Language, Texts> = { it, en };

/** The texts in the language of the interface. */
export function useTexts(): Texts {
  return texts[useSettings().language];
}
