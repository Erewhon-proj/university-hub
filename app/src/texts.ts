import type { NewsType } from "./lib/api/news";
import type { Semester } from "./lib/api/subjects";
import type { DegreeCourse } from "./lib/api/universities";
import { useSettings } from "./settings/SettingsContext";
import type { ContactKind } from "./features/info/contacts";
import type { AccessLevel, Language, ThemeChoice } from "./settings/settings";
import type { ChoiceStep } from "./university/choice";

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
    close: "Chiudi",
    loading: "Caricamento…",
  },
  news: {
    search: "Cerca nelle notizie",
    filters: { source: "Sorgente", type: "Tipologia", period: "Periodo", saved: "Salvate" },
    done: "Fatto",
    wholeDepartment: "Generali del dipartimento",
    otherDepartments: "Altri dipartimenti",
    openDepartment: (name: string) => `Mostra le sorgenti di ${name}`,
    closeDepartment: (name: string) => `Nascondi le sorgenti di ${name}`,
    notLoaded: (names: string) => `Non caricate: ${names}`,
    types: {
      exams: "Esami",
      calls: "Bandi e borse",
      teaching: "Didattica",
      graduation: "Lauree",
      events: "Eventi",
      internships: "Tirocini",
      other: "Altro",
    } satisfies Record<NewsType, string>,
    periods: {
      all: "Tutte",
      last7: "Ultimi 7 giorni",
      last30: "Ultimi 30 giorni",
      range: "Scegli le date",
    },
    // The active period, short, on the button of the filter bar.
    periodShort: { last7: "7 gg", last30: "30 gg" },
    calendar: {
      previous: "Mese precedente",
      next: "Mese successivo",
      pickFirst: "Tocca il primo giorno",
      pickLast: "Tocca l'ultimo giorno",
    },
    // The day is given only when it is not today.
    collected: (count: number, time: string, day: string | null) =>
      `${count} ${count === 1 ? "notizia" : "notizie"} · aggiornate ${day === null ? "" : `il ${day} `}alle ${time}`,
    refresh: "Aggiorna",
    collecting: "Il server sta raccogliendo le notizie: riprova tra qualche minuto.",
    noResults: "Nessuna notizia corrisponde alla ricerca o ai filtri.",
    noSaved: "Non hai ancora salvato notizie.",
    clearAll: "Azzera ricerca e filtri",
    save: "Salva",
    unsave: "Togli dalle salvate",
    openOriginal: "Apri sul sito ufficiale",
    onlyOnTheSite: "Il testo di questo avviso si legge sul sito ufficiale.",
    signedBy: (author: string) => `Firmato da ${author}`,
    notFound: "Notizia non trovata",
  },
  university: {
    firstLaunch: {
      title: "Da dove vuoi iniziare?",
      text: "Scegli il tuo ateneo. Potrai cambiarlo quando vuoi.",
    },
    none: "Nessun ateneo scelto",
    sheetTitle: "Dove studi",
    // The parts of the choice, as headings of its steps and labels of its rows.
    parts: {
      university: "Ateneo",
      department: "Dipartimento",
      course: "Corso di laurea",
    } satisfies Record<ChoiceStep, string>,
    change: "Cambia",
    // What each "Cambia" changes, for screen readers.
    changePart: {
      university: "Cambia ateneo",
      department: "Cambia dipartimento",
      course: "Cambia corso di laurea",
    } satisfies Record<ChoiceStep, string>,
    switch: "Cambia ateneo o dipartimento",
    levels: { bachelor: "triennale", master: "magistrale" } satisfies Record<
      DegreeCourse["level"],
      string
    >,
  },
  connection: {
    unreachable: "Backend non raggiungibile",
    savedData: "Vedi i dati salvati sul telefono.",
    ok: "OK",
  },
  info: {
    title: "Contatti e segreteria",
    kinds: {
      address: "Indirizzo",
      phone: "Telefono",
      email: "Email",
      openingHours: "Orari",
      website: "Sito",
    } satisfies Record<ContactKind, string>,
  },
  subjects: {
    credits: (credits: number) => `${credits} CFU`,
    // The credits of a subject taken from another course, with the name of that course.
    creditsFrom: (credits: number, course: string) => `${credits} CFU · ${course}`,
    none: "Non hai ancora aggiunto materie.",
    add: "Aggiungi materie",
    remove: (name: string) => `Rimuovi ${name}`,
    search: "Cerca una materia",
    year: (year: number) => `${year}° anno`,
    noResults: "Nessuna materia trovata.",
    savedCopy: (date: string) => `Elenco non aggiornato. Vedi quello del ${date}.`,
    addByHand: "Aggiungi a mano",
    searchElsewhere: "Cerca in un altro corso",
    noCatalogue: "Le materie di questo dipartimento non sono ancora disponibili.",
    chooseAnother: "Scegli un altro corso",
    form: {
      name: "Nome",
      credits: "CFU",
      year: "Anno (facoltativo)",
      semester: "Semestre (facoltativo)",
      notGiven: "Non indicato",
      // The short label of each semester, and the name that screen readers say.
      semesters: {
        first: { label: "1°", name: "Primo" },
        second: { label: "2°", name: "Secondo" },
        fullYear: { label: "Annuale", name: "Annuale" },
      } satisfies Record<Semester, { label: string; name: string }>,
      wrong: {
        name: "Scrivi il nome della materia.",
        credits: (min: number, max: number) => `Scrivi un numero intero da ${min} a ${max}.`,
      },
      save: "Salva",
    },
  },
  booklet: {
    average: "Media ponderata",
    graduationBase: "Base di laurea",
    passedCredits: "CFU superati",
    note: "La lode conta 30. I punti bonus del tuo corso non sono inclusi.",
    // Read by screen readers in place of "–".
    notAvailable: "non disponibile",
    // The label shown for a result that is not a plain grade, and the name screen readers say.
    honours: { label: "30L", name: "30 e lode" },
    passed: "Idoneo",
    result: "Voto",
    noResult: "nessuno",
    openResult: (name: string, credits: string, result: string) =>
      `${name}, ${credits}, voto: ${result}`,
    removeResult: "Togli voto",
    removal: {
      title: (name: string) => `Rimuovere ${name}?`,
      resultLost: "Perderai anche il risultato dell'esame.",
      confirm: "Rimuovi",
      cancel: "Annulla",
    },
  },
  exams: {
    title: "Prossimi appelli",
    none: "Nessun appello in programma",
    byHand: "Materia aggiunta a mano, date non disponibili",
    unavailable: "Date non disponibili",
    // The backend may have to read the site of the university first, slowly as the site asks.
    loading: "Caricamento delle date. La prima volta può servire circa un minuto.",
    allTaken: "Non hai altri esami da dare.",
    special: "Straordinario o riservato",
    savedCopy: (date: string) => `Date non aggiornate. Vedi quelle del ${date}.`,
  },
  profile: {
    open: "Profilo",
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
    close: "Close",
    loading: "Loading…",
  },
  news: {
    search: "Search the news",
    filters: { source: "Source", type: "Type", period: "Period", saved: "Saved" },
    done: "Done",
    wholeDepartment: "Whole department",
    otherDepartments: "Other departments",
    openDepartment: (name: string) => `Show the sources of ${name}`,
    closeDepartment: (name: string) => `Hide the sources of ${name}`,
    notLoaded: (names: string) => `Not loaded: ${names}`,
    types: {
      exams: "Exams",
      calls: "Calls and grants",
      teaching: "Teaching",
      graduation: "Graduation",
      events: "Events",
      internships: "Internships",
      other: "Other",
    },
    periods: {
      all: "All",
      last7: "Last 7 days",
      last30: "Last 30 days",
      range: "Pick the dates",
    },
    periodShort: { last7: "7 d", last30: "30 d" },
    calendar: {
      previous: "Previous month",
      next: "Next month",
      pickFirst: "Tap the first day",
      pickLast: "Tap the last day",
    },
    collected: (count: number, time: string, day: string | null) =>
      `${count} news ${count === 1 ? "item" : "items"} · updated ${day === null ? "" : `on ${day} `}at ${time}`,
    refresh: "Refresh",
    collecting: "The server is collecting the news: try again in a few minutes.",
    noResults: "No news matches the search or the filters.",
    noSaved: "You have not saved any news yet.",
    clearAll: "Clear search and filters",
    save: "Save",
    unsave: "Remove from saved",
    openOriginal: "Open the official page",
    onlyOnTheSite: "The text of this notice is on the official page.",
    signedBy: (author: string) => `Signed by ${author}`,
    notFound: "News item not found",
  },
  university: {
    firstLaunch: {
      title: "Where do you want to start?",
      text: "Choose your university. You can change it whenever you like.",
    },
    none: "No university chosen",
    sheetTitle: "Where you study",
    parts: { university: "University", department: "Department", course: "Degree course" },
    change: "Change",
    changePart: {
      university: "Change university",
      department: "Change department",
      course: "Change degree course",
    },
    switch: "Change university or department",
    levels: { bachelor: "bachelor", master: "master" },
  },
  connection: {
    unreachable: "Backend not reachable",
    savedData: "You are seeing the data saved on the phone.",
    ok: "OK",
  },
  info: {
    title: "Contacts and student office",
    kinds: {
      address: "Address",
      phone: "Phone",
      email: "Email",
      openingHours: "Opening hours",
      website: "Website",
    },
  },
  subjects: {
    // The credits of Italian universities, which keep their name in English.
    credits: (credits) => `${credits} CFU`,
    creditsFrom: (credits, course) => `${credits} CFU · ${course}`,
    none: "You have not added any subjects yet.",
    add: "Add subjects",
    remove: (name) => `Remove ${name}`,
    search: "Search for a subject",
    year: (year) => `Year ${year}`,
    noResults: "No subjects found.",
    savedCopy: (date) => `List not updated. You are seeing the one from ${date}.`,
    addByHand: "Add by hand",
    searchElsewhere: "Search in another course",
    noCatalogue: "The subjects of this department are not available yet.",
    chooseAnother: "Choose another course",
    form: {
      name: "Name",
      credits: "CFU",
      year: "Year (optional)",
      semester: "Semester (optional)",
      notGiven: "Not given",
      semesters: {
        first: { label: "1st", name: "First" },
        second: { label: "2nd", name: "Second" },
        fullYear: { label: "Full year", name: "Full year" },
      },
      wrong: {
        name: "Write the name of the subject.",
        credits: (min, max) => `Write a whole number from ${min} to ${max}.`,
      },
      save: "Save",
    },
  },
  booklet: {
    average: "Weighted average",
    graduationBase: "Graduation base",
    passedCredits: "CFU passed",
    note: "Honours count as 30. The bonus points of your course are not included.",
    notAvailable: "not available",
    honours: { label: "30L", name: "30 with honours" },
    passed: "Passed",
    result: "Grade",
    noResult: "none",
    openResult: (name, credits, result) => `${name}, ${credits}, grade: ${result}`,
    removeResult: "Remove grade",
    removal: {
      title: (name) => `Remove ${name}?`,
      resultLost: "You will also lose the result of the exam.",
      confirm: "Remove",
      cancel: "Cancel",
    },
  },
  exams: {
    title: "Next exams",
    none: "No exams scheduled",
    byHand: "Added by hand, dates not available",
    unavailable: "Dates not available",
    loading: "Loading the dates. The first time it can take about a minute.",
    allTaken: "You have no exams left to take.",
    special: "Special or reserved",
    savedCopy: (date) => `Dates not updated. You are seeing those from ${date}.`,
  },
  profile: {
    open: "Profile",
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
