import { useState, type ReactNode } from "react";

import type { Service } from "../../lib/api/catalogue";
import { useSettings } from "../../settings/SettingsContext";
import { useOpener } from "../opening/OpenerContext";
import { serviceOpening } from "../opening/opening";
import { AccessSheet } from "../profile/AccessSheet";
import { canOpen } from "./catalogueRules";
import { ServiceDetails, ServiceSummary } from "./ServiceInfo";

/**
 * Opens a service, from Services or from the bar. A service that needs a higher access than the
 * user's opens the access sheet of the profile instead. Draw `accessSheet` where the hook is used.
 */
export function useServiceOpener(): {
  openService: (service: Service) => void;
  isLocked: (service: Service) => boolean;
  accessSheet: ReactNode;
} {
  const { settings } = useSettings();
  const { open } = useOpener();
  const [accessOpen, setAccessOpen] = useState(false);

  function isLocked(service: Service): boolean {
    return !canOpen(service.access, settings.accessLevel);
  }

  function openService(service: Service) {
    if (isLocked(service)) {
      setAccessOpen(true);
      return;
    }
    open(serviceOpening(service), {
      summary: <ServiceSummary service={service} />,
      details: <ServiceDetails service={service} />,
    });
  }

  return {
    openService,
    isLocked,
    accessSheet: <AccessSheet visible={accessOpen} onClose={() => setAccessOpen(false)} />,
  };
}
