import { createConnectTransport } from "@connectrpc/connect-web";
import { createClient, type Client } from "@connectrpc/connect";
import { FenceAdminService } from "~/gen/fence/v1/admin_pb";

const apiUrl = import.meta.env.VITE_API_URL;
// This transport is going to be used throughout the app
const transport = createConnectTransport({
  baseUrl: apiUrl,
});

const client = createClient(FenceAdminService, transport);
export function useClient(): Client<typeof FenceAdminService> {
  return client;
}
