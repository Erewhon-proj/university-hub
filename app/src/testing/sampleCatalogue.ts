import type { Channel, Service } from "../lib/api/catalogue";

/** An invented service, for tests: a web app, changed by `changes`. */
export function makeService(changes: Partial<Service> = {}): Service {
  return {
    id: "study-room",
    department: null,
    name: { it: "Aule studio", en: "Study rooms" },
    description: { it: "I posti liberi.", en: "Free seats." },
    category: "study",
    tags: [{ it: "Aule", en: "Rooms" }],
    kind: "web",
    author: "Autore di prova",
    code: null,
    icon: null,
    access: "guest",
    url: "https://study.example.test",
    module: null,
    official: false,
    app: null,
    logo: null,
    ...changes,
  };
}

/** An invented native service of `module`. */
export function makeModuleService(module: string, changes: Partial<Service> = {}): Service {
  return makeService({
    id: module,
    name: { it: `Modulo ${module}`, en: `Module ${module}` },
    category: "information",
    kind: "native",
    author: "University Hub",
    url: null,
    module,
    ...changes,
  });
}

/** An invented link, for tests: a website, changed by `changes`. */
export function makeChannel(changes: Partial<Channel> = {}): Channel {
  return {
    id: "site",
    department: null,
    name: { it: "Sito di prova", en: "Test site" },
    platform: "website",
    form: "site",
    category: "university",
    official: true,
    maintainer: "Ateneo di prova",
    url: "https://site.example.test/page",
    ...changes,
  };
}
