import { fromJsonString, toJsonString } from "@bufbuild/protobuf";
import { TenantSchema, type Tenant } from "~/gen/fence/v1/admin_pb";

export function setTenant(tenant: Tenant) {
  sessionStorage.setItem("tenant", toJsonString(TenantSchema, tenant));
  dispatchEvent(new Event("tenant-update"));
}
export function useTenant() {
  const raw = sessionStorage.getItem("tenant");
  if (raw !== null) {
    return { tenant: fromJsonString(TenantSchema, raw), setTenant };
  }
  return { tenant: undefined, setTenant };
}
