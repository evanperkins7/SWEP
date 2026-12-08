import { createContext, useContext, useId, useState } from "react";
import type { ComponentProps } from "react";
import { roomCode, text } from "./domain/validation.ts";

const labels: Record<string, string> = {
  course: "room name",
  title: "welcome message",
  name: "name",
  question: "question",
};
const Fields = createContext<{
  prefix: string;
  errors: Record<string, string>;
}>({ prefix: "", errors: {} });
export function ValidatedForm({
  onSubmit,
  children,
  ...props
}: ComponentProps<"form">) {
  const prefix = useId();
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <Fields.Provider value={{ prefix, errors }}>
      <form
        {...props}
        noValidate
        onChange={(event) => {
          const target: EventTarget = event.target;
          if (!(
            target instanceof HTMLInputElement ||
            target instanceof HTMLTextAreaElement
          ))
            return;
          const name = target.name;
          if (errors[name])
            setErrors((previous) => {
              const next = { ...previous };
              delete next[name];
              return next;
            });
        }}
        onSubmit={(event) => {
          const form = event.currentTarget;
          const data = new FormData(form);
          const issues: Record<string, string> = {};
          let first: HTMLElement | undefined;
          for (const input of form.elements) {
            if (
              !(
                input instanceof HTMLInputElement ||
                input instanceof HTMLTextAreaElement
              ) ||
              !input.required ||
              !input.name
            )
              continue;
            const name = input.name;
            try {
              if (name === "roomCode") roomCode(input.value);
              else if (name === "topic") {
                if (!data.get(name)) throw new Error("Choose a help topic.");
              } else
                text(
                  input.value,
                  labels[name] ?? name,
                  input.maxLength >= 0 ? input.maxLength : Infinity,
                );
            } catch (error) {
              issues[name] =
                error instanceof Error ? error.message : "Check this field.";
              first ??= input;
            }
          }
          setErrors(issues);
          if (first) {
            event.preventDefault();
            first.focus();
            return;
          }
          onSubmit?.(event);
        }}
      >
        {children}
      </form>
    </Fields.Provider>
  );
}
function useField(name?: string) {
  const { prefix, errors } = useContext(Fields);
  return name && errors[name]
    ? { "aria-invalid": true as const, "aria-describedby": prefix + "-" + name }
    : {};
}
export function FieldInput(props: ComponentProps<"input">) {
  return <input {...props} {...useField(props.name)} />;
}
export function FieldTextarea(props: ComponentProps<"textarea">) {
  return <textarea {...props} {...useField(props.name)} />;
}
export function FieldError({ name }: { name: string }) {
  const { prefix, errors } = useContext(Fields);
  return errors[name] ? (
    <p role="alert" className="form-error" id={prefix + "-" + name}>
      {errors[name]}
    </p>
  ) : null;
}
