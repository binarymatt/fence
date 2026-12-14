import { useTenant } from "~/lib/tenant";
import type { Route } from "./+types/users";
import type { Entity } from "~/gen/fence/v1/fence_pb";
import { useClient } from "~/lib/client";
import { Button } from "~/components/ui/button";
import { Link } from "react-router";
import { useTitleEffect } from "~/components/ui/title";

export async function clientLoader({ }: Route.ClientLoaderArgs): Promise<
  Entity[]
> {
  const { tenant } = useTenant();
  const client = useClient();
  const resp = await client.listUsers({ tenant: tenant?.id }).catch((error) => {
    return undefined;
  });
  const users = resp ? resp.users : [];
  return users;
}
export default function Page() {
  useTitleEffect("Users");

  const { tenant } = useTenant();
  if (!tenant?.id) {
    return <>Tenant Missing</>;
  }
  return (
    <div className="">
      <Button asChild variant="outline">
        <Link to="/users/new">Create User</Link>
      </Button>
    </div>
  );
}
