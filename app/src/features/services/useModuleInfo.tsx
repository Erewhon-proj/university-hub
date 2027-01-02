import type { EntryInfo } from "../opening/entryInfo";
import { useCatalogue } from "./CatalogueContext";
import { loadedData, moduleService, type AppModule } from "./catalogueRules";
import { ServiceDetails, ServiceSummary } from "./ServiceInfo";

/**
 * The info sheet of a module's page: that of the native service the catalogue lists for it.
 * `null` while the catalogue loads, or when it does not list the module.
 */
export function useModuleInfo(module: AppModule): EntryInfo | null {
  const { services } = useCatalogue();
  const loaded = loadedData(services);
  if (loaded === null) {
    return null;
  }
  const service = moduleService(loaded, module);
  return service === null
    ? null
    : {
        summary: <ServiceSummary service={service} />,
        details: <ServiceDetails service={service} />,
      };
}
