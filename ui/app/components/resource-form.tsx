import { create } from "@bufbuild/protobuf";
import { useForm } from "@felte/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "~/components/ui/field";

import {
  EntitySchema,
  UIDSchema,
  type Entity,
  type UID,
} from "~/gen/fence/v1/fence_pb";
import { PlusIcon, Trash2Icon } from "lucide-react";

interface formProps {
  onSubmit: (entity: Entity) => void;
  onCancel?: () => void;
}
export function EntityForm({ onSubmit, onCancel }: formProps) {
  const { form, data, addField, unsetField } = useForm({
    initialValues: {
      parents: [] as UID[],
      attributes: [] as Record<string, string>[],
      tags: [] as Record<string, string>[],
    },
    onSubmit: (values) => {
      console.log(values);
      let entity = create(EntitySchema);
      let uid = create(UIDSchema);
      onSubmit(entity);
    },
  });
  const tags = data("tags");
  function removeTag(index: number) {
    return () => unsetField(`tags.${index}`);
  }

  function addTag(index: number) {
    return () => addField(`tags`, { name: "", value: "" }, index);
  }
  const attributes = data("attributes");
  function removeAttribute(index: number) {
    return () => unsetField(`attributes.${index}`);
  }

  function addAttribute(index: number) {
    return () => addField(`attributes`, { name: "", value: "" }, index);
  }

  return (
    <form ref={form}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="branch">Branch</FieldLabel>
          <Input name="branch" placeholder="main" autoComplete="off" required />
          <FieldError></FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="Commit">Commit</FieldLabel>
          <Input name="commit" placeholder="" autoComplete="off" required />
          <FieldError></FieldError>
        </Field>

        <FieldSet>
          <FieldLegend variant="label">Attributes</FieldLegend>
          <FieldDescription>
            Key/value pairs of attributes to add to a entity.
          </FieldDescription>
          {attributes.map((entry, index) => (
            <Field key={entry.key} orientation="horizontal">
              <Input
                aria-label="Key"
                placeholder="Key"
                autoComplete="off"
                name={`entries.${index}.name`}
              />
              <Input
                aria-label="Value"
                placeholder="Value"
                autoComplete="off"
                name={`entries.${index}.value`}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove entry"
                onClick={removeAttribute(index)}
              >
                <Trash2Icon />
              </Button>
            </Field>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={addAttribute(attributes.length)}
          >
            <PlusIcon />
            Add entry
          </Button>
          <FieldError></FieldError>
        </FieldSet>
      </FieldGroup>
      {onCancel && (
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button type="submit">Create environment</Button>
    </form>
  );
}
