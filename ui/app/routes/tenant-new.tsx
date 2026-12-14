import { create } from "@bufbuild/protobuf";
import { useForm } from "@felte/react";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardFooter } from "~/components/ui/card";
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { TenantSchema } from "~/gen/fence/v1/admin_pb";
import { createValidator } from "@bufbuild/protovalidate";
import { useState } from "react";
import { useClient } from "~/lib/client";
import { redirect } from "react-router";

export default function Page() {
  const validator = createValidator();
  const client = useClient();
  const [error, setError] = useState("");
  const { form } = useForm({
    onSubmit: async (values) => {
      console.log("submitting");
      let tenant = create(TenantSchema, values);
      const result = validator.validate(TenantSchema, tenant);
      if (result.kind !== "valid") {
        const error = result.violations?.map((v) => v.message).join();
        setError(error ?? "");
        return;
      }
      setError("");
      await client.createTenant({ tenant: tenant });
      redirect("/tenants");
    },
  });
  return (
    <div className="grid h-screen place-items-center">
      <Card className="w-full max-w-sm">
        <form ref={form}>
          <CardContent className="p-4">
            <Field>
              <FieldLabel htmlFor="input-name">Name</FieldLabel>
              <Input id="input-name" type="text" name="name" />
              {error ? <FieldError>{error}</FieldError> : ""}
            </Field>
          </CardContent>
          <CardFooter className="p-4">
            <Button type="submit" className="w-full">
              Create Tenant
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
