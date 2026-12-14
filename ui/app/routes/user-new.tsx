import { create, fromJson } from "@bufbuild/protobuf";
import { useForm } from "@felte/react";
import { Button } from "~/components/ui/button";
import { Field, FieldSet, FieldGroup, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { useTitleEffect } from "~/components/ui/title";
import { EntitySchema, type Entity } from "~/gen/fence/v1/fence_pb";
import { useClient } from "~/lib/client";
import { useTenant } from "~/lib/tenant";
import { v7 as uuidv7 } from "uuid";
import { CircleX } from "lucide-react";
import { CreateUserRequestSchema } from "~/gen/fence/v1/admin_pb";
import { Label } from "~/components/ui/label";
import { ValueSchema } from "@bufbuild/protobuf/wkt";
type UserForm = {
  id: string;
  attributes: { [key: string]: string | number }[];
  tags: { [key: string]: string | number }[];
};
export default function Page() {
  useTitleEffect("New User");
  const { form, data, addField, unsetField } = useForm<UserForm>({
    initialValues: {
      id: uuidv7(),
      attributes: [],
      tags: [],
    },
    onSubmit: async (values) => {
      console.log(values);
      const client = useClient();
      const { tenant } = useTenant();
      const attributes = Object.fromEntries(
        values.attributes.map((item) => [
          item["name"],
          fromJson(ValueSchema, item["value"]),
        ]),
      );
      const tags = Object.fromEntries(
        values.tags.map((item) => [
          item["name"],
          fromJson(ValueSchema, item["value"]),
        ]),
      );
      const user = create(EntitySchema, {
        uid: { id: values.id || uuidv7(), type: "User" },
        attributes: attributes,
        tags: tags,
      });
      const req = create(CreateUserRequestSchema, {
        tenant: tenant?.id,
        user: user,
      });
      console.log("create user request", req);
      await client.createUser(req);
    },
  });
  const addAttribute = () => {
    addField("attributes", { name: "", value: "" });
  };
  const deleteAttribute = (index: number) => {
    return () => unsetField(`attributes.${index}`);
  };
  const attributes = data("attributes");
  const tags = data("tags");
  const addTag = () => {
    return () => addField("tags", { name: "", value: "" });
  };
  const deleteTag = (index: number) => {
    return () => unsetField(`tags.${index}`);
  };
  return (
    <div className="">
      <form ref={form}>
        <FieldGroup>
          <FieldSet>
            <Field>
              <FieldLabel htmlFor="user-id">User Id</FieldLabel>
              <Input id="user-id" name="id" placeholder={uuidv7()} required />
            </Field>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Attributes</h2>
              <Button variant="outline" onClick={() => addAttribute()}>
                Add Attribute
              </Button>
            </div>
            {attributes.map((attr, index) => (
              <div
                className="flex w-full items-end gap-2"
                key={"attribute" + index}
              >
                <Field>
                  <FieldLabel htmlFor={`attributes.${index}.name`}>
                    Name
                  </FieldLabel>
                  <Input
                    id={`attributes.${index}.name`}
                    name={`attributes.${index}.name`}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`attributes.${index}.value`}>
                    Value
                  </FieldLabel>
                  <Input
                    id={`attributes.${index}.value`}
                    name={`attributes.${index}.value`}
                    required
                  />
                </Field>
                <Button
                  className="ml-auto"
                  variant="destructive"
                  size="icon"
                  onClick={deleteAttribute(index)}
                >
                  <CircleX />
                </Button>
              </div>
            ))}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Tags</h2>
              <Button variant="outline" onClick={addTag()}>
                Add Tag
              </Button>
            </div>
            {tags.map((tag, index) => (
              <div className="flex w-full items-end gap-2" key={tag.key}>
                <Field>
                  <FieldLabel htmlFor={`tags.${index}.name`}>Name</FieldLabel>
                  <Input
                    id={`tags.${index}.name`}
                    name={`tags.${index}.name`}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`tags.${index}.value`}>Value</FieldLabel>
                  <Input
                    id={`tags.${index}.value`}
                    name={`tags.${index}.value`}
                    required
                  />
                </Field>
                <Button
                  className="ml-auto"
                  variant="destructive"
                  size="icon"
                  onClick={deleteTag(index)}
                >
                  <CircleX />
                </Button>
              </div>
            ))}
          </FieldSet>
          <Field orientation="horizontal">
            <Button type="submit">Submit</Button>
            <Button variant="outline" type="button">
              Cancel
            </Button>
          </Field>
        </FieldGroup>
      </form>
    </div>
  );
}
