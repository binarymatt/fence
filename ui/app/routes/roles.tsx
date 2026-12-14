import type { Entity } from "~/gen/fence/v1/fence_pb";
import type { Route } from "./+types/roles";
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

import { Link, NavLink, useRevalidator } from "react-router";
import { useTenant } from "~/lib/tenant";
import { useTitleEffect } from "~/components/ui/title";

export async function clientLoader({ }: Route.ClientLoaderArgs): Promise<
  Entity[]
> {
  console.log("loading data");
  const { tenant } = useTenant();
  const client = useClient();
  console.log("got client");
  const resp = await client.listRoles({ tenant: tenant?.id }).catch((error) => {
    console.log(error.message);
    return undefined;
  });
  console.log("received response", resp);
  const roles = resp ? resp.roles : [];
  return roles;
}

export default function RolesPage({ loaderData: roles }: Route.ComponentProps) {
  useTitleEffect("Roles");
  const { tenant } = useTenant();
  if (!tenant?.id) {
    return <>Tenant Missing</>;
  }
  return (
    <div className="">
      <Button asChild variant="outline">
        <Link to="/roles/new">Create Role</Link>
      </Button>
      <Table>
        <TableCaption>List of curent roles</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">Name</TableHead>
            <TableHead></TableHead>
            <TableHead></TableHead>
            <TableHead>Created At</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {roles.map((role) => (
            <TableRow key={role.uid?.id}>
              <TableCell className="font-medium">
                <NavLink to={`/roles/${role.uid?.id}`}>
                  {role.attributes.name}
                </NavLink>
              </TableCell>
              <TableCell>{getStatus(environment.status)}</TableCell>
              <TableCell> {environment.branch}</TableCell>
              <TableCell>
                {timestampToDate(environment.createdAt).toISOString()}
              </TableCell>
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
                    <DropdownMenuItem>Edit</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(environment.id)}
                    >
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow></TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}
