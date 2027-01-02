/**
 * The catalogue of a department: its services and its channels. It comes from the backend of the
 * university, or from the sample catalogue, marked "demo", when the university has no backend.
 */
import { SAMPLE_CHANNELS, SAMPLE_SERVICES } from "../../features/services/sampleCatalogue";
import { loadCommunityData, type DataResult, type FetchFunction } from "./dataSource";
import type { components } from "./schema";

export type Service = components["schemas"]["Service"];
export type Channel = components["schemas"]["Channel"];
export type ServiceCategory = components["schemas"]["ServiceCategory"];
export type ServiceKind = components["schemas"]["ServiceKind"];
export type ChannelCategory = components["schemas"]["ChannelCategory"];
export type ChannelPlatform = components["schemas"]["ChannelPlatform"];
export type ChannelForm = components["schemas"]["ChannelForm"];
export type AccessLevel = components["schemas"]["AccessLevel"];

/** Load the services of a department, and of its whole university. */
export function loadServices(
  backend: string | null,
  departmentId: string,
  fetchFunction?: FetchFunction,
): Promise<DataResult<Service[]>> {
  return loadCommunityData(
    backend,
    (client, signal) =>
      client.GET("/v1/departments/{department_id}/services", {
        params: { path: { department_id: departmentId } },
        signal,
      }),
    SAMPLE_SERVICES,
    fetchFunction,
  );
}

/** Load the channels and links of a department, and of its whole university. */
export function loadChannels(
  backend: string | null,
  departmentId: string,
  fetchFunction?: FetchFunction,
): Promise<DataResult<Channel[]>> {
  return loadCommunityData(
    backend,
    (client, signal) =>
      client.GET("/v1/departments/{department_id}/channels", {
        params: { path: { department_id: departmentId } },
        signal,
      }),
    SAMPLE_CHANNELS,
    fetchFunction,
  );
}
