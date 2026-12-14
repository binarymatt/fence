import type { Tenant } from "~/gen/fence/v1/admin_pb";

import type { Route } from "./+types/tenants";
import { useClient } from "~/lib/client";
import { Button } from "~/components/ui/button";
import {
  Table,
  TableBody,
  TableCaption,
  TableHead,
  TableCell,
  TableHeader,
  TableRow,
  TableFooter,
} from "~/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { MoreHorizontalIcon } from "lucide-react";
import type { UID } from "~/gen/fence/v1/fence_pb";
import { Link } from "react-router";
import { useTenant } from "~/lib/tenant";

export async function clientLoader({ }: Route.ClientLoaderArgs): Promise<
  Tenant[]
> {
  console.log("getting tenant client");
  const client = useClient();
  console.log("use clients");
  const resp = await client.listTenants({}).catch((error) => {
    console.error("Database step failed:", error);
    throw new Error("Failed to save user data", { cause: error });
  });
  console.log(resp);
  return resp.tenants;
}

export default function Page({ loaderData: tenants }: Route.ComponentProps) {
  const onDelete = (id: UID) => { };
  const { setTenant } = useTenant();
  const onChoose = (tenant: Tenant) => {
    setTenant(tenant);
  };
  return (
    <div className="px-4 lg:px-6">
      <div className="text-right">
        <Button asChild>
          <Link to="/tenants/new">Create Tenant</Link>
        </Button>
      </div>
      <Table>
        <TableCaption>Tenants.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">Name</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tenants.map((tenant) => (
            <TableRow key={tenant.id?.id}>
              <TableCell className="">{tenant.name}</TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button variant="ghost" size="icon" className="size-8">
                        <MoreHorizontalIcon />
                        <span className="sr-only">Open menu</span>
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onChoose(tenant)}>
                      Choose
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(tenant.id)}
                    >
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
