import { useCatalogue } from "../services/CatalogueContext";
import { useUniversity } from "../../university/UniversityContext";
import { isOffline, savedSince } from "./offline";

/**
 * Whether a backend does not answer, when the saved lists of the department were saved, and how
 * to ask every backend again.
 */
export function useOffline(): {
  offline: boolean;
  savedAt: string | null;
  retry: () => Promise<void>;
} {
  const { connection, refresh } = useUniversity();
  const { services, channels, reload, reloadChannels } = useCatalogue();
  const results = [services, channels];
  return {
    offline: isOffline(connection, results),
    savedAt: savedSince(results),
    retry: async () => {
      reload();
      reloadChannels();
      await refresh();
    },
  };
}
