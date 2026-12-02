"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import type { ActionState } from "@/app/admin/actions";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

function Submit({ label, className }: { label: React.ReactNode; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />} {label}
    </button>
  );
}

export function ActionForm({
  action,
  id,
  label,
  className = "btn-dark",
  confirmText,
  children,
  encType,
}: {
  action: Action;
  id?: string;
  label: React.ReactNode;
  className?: string;
  confirmText?: string;
  children?: React.ReactNode;
  encType?: "multipart/form-data";
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form
      action={formAction}
      encType={encType}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
      className="space-y-3"
    >
      {id && <input type="hidden" name="id" value={id} />}
      {children}
      <Submit label={label} className={className} />
      {state && (
        <p role="status" className={`flex items-start gap-2 text-sm ${state.ok ? "text-forest-700" : "text-red-600"}`}>
          {state.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          {state.message}
        </p>
      )}
    </form>
  );
}
