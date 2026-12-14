import { useTitleEffect } from "~/components/ui/title";
import { useTenant } from "~/lib/tenant";

export default function Page() {
  useTitleEffect("Resources");
  const { tenant } = useTenant();
  if (!tenant?.id) {
    return <>Tenant Missing</>;
  }
  return <>Resources</>;
}
