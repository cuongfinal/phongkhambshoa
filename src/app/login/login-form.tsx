"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Field, Input } from "@/components/ui";
import { FormMessage, SubmitButton } from "@/components/ui/client";
import { login } from "@/lib/actions";
import type { FormState } from "@/lib/validation";

export function LoginForm() {
  const next = useSearchParams().get("next") ?? "";
  const [state, action] = useActionState<FormState, FormData>(login, {});

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <Field label="Tên đăng nhập" htmlFor="username">
        <Input
          id="username"
          name="username"
          autoComplete="username"
          defaultValue={state.values?.username}
          required
          autoFocus
        />
      </Field>
      <Field label="Mật khẩu" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton className="w-full" pendingText="Đang đăng nhập…">
        Đăng nhập
      </SubmitButton>
    </form>
  );
}
