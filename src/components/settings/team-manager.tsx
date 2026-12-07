"use client";

import { useLocale } from "@/i18n/client";
import { formatDate } from "@/i18n/translate";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { InfoTip } from "@/components/info-tip";
import { KeyRound, Mail, Pencil, Plus, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { ROLES, type Role } from "@/db/schema";
import { Badge, Button, Card, cn, Field, inputClass } from "@/components/ui";
import { PASSWORD_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/permissions";
import { saveTeamMember } from "@/lib/team/actions";
import type { TeamMember } from "@/lib/team/queries";

export function TeamManager({ team, myId }: { team: TeamMember[]; myId: string }) {
  const [editing, setEditing] = useState<TeamMember | "new" | null>(null);
  const active = team.filter((m) => m.active);
  const inactive = team.filter((m) => !m.active);

  return (
    <div className="max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600"><Tr text={"Everyone signs in with a PIN on the shop tablet. Owners, managers and bookkeepers can also use email and a password from anywhere."} />{" "}<InfoTip id="settings.team" />
        </p>
        <Button variant="primary" className="shrink-0" onClick={() => setEditing("new")}>
          <Plus className="size-4" />{" "}<Tr text={"Add person"} /></Button>
      </div>

      <Card className="divide-y divide-stone-100">
        {active.map((m) => (
          <MemberRow key={m.id} member={m} isMe={m.id === myId} onEdit={() => setEditing(m)} />
        ))}
      </Card>

      {inactive.length > 0 && (
        <>
          <h2 className="mt-8 mb-2 text-sm font-semibold text-stone-500"><Tr text={"Deactivated"} /></h2>
          <Card className="divide-y divide-stone-100 opacity-75">
            {inactive.map((m) => (
              <MemberRow key={m.id} member={m} isMe={false} onEdit={() => setEditing(m)} />
            ))}
          </Card>
        </>
      )}

      <Card className="mt-8 p-4">
        <h2 className="mb-2 text-sm font-semibold text-stone-900"><Tr text={"What each role can do"} /></h2>
        <dl className="space-y-1.5 text-sm">
          {ROLES.map((r) => (
            <div key={r} className="flex gap-3">
              <dt className="w-24 shrink-0 font-medium text-stone-800"><Tr text={ROLE_LABELS[r]} /></dt>
              <dd className="text-stone-600"><Tr text={ROLE_DESCRIPTIONS[r]} /></dd>
            </div>
          ))}
        </dl>
      </Card>

      {editing && (
        <MemberDialog
          member={editing === "new" ? null : editing}
          isMe={editing !== "new" && editing.id === myId}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function MemberRow({ member: m, isMe, onEdit }: { member: TeamMember; isMe: boolean; onEdit: () => void }) {
  const t = useT();
  const locale = useLocale();
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-stone-900">
          {m.name}
          {isMe && <span className="ml-1.5 text-xs font-normal text-stone-500"><Tr text={"(you)"} /></span>}
        </p>
        <p className="flex flex-wrap items-center gap-x-3 text-xs text-stone-500">
          {m.hasPin && (
            <span className="inline-flex items-center gap-1">
              <KeyRound className="size-3" />{" "}<Tr text={"PIN"} /></span>
          )}
          {m.email && (
            <span className="inline-flex items-center gap-1">
              <Mail className="size-3" /> {m.email}
            </span>
          )}
          <span>
            {m.lastSignInAt
              ? t("Last signed in {date}", { date: formatDate(locale, m.lastSignInAt) })
              : <Tr text={"Never signed in"} />}
          </span>
        </p>
      </div>
      <Badge tone={m.role === "owner" ? "brand" : "neutral"}><Tr text={ROLE_LABELS[m.role]} /></Badge>
      <Button size="sm" variant="ghost" onClick={onEdit}>
        <Pencil className="size-4" />{" "}<Tr text={"Edit"} /></Button>
    </div>
  );
}

function MemberDialog({
  member,
  isMe,
  onClose,
}: {
  member: TeamMember | null;
  isMe: boolean;
  onClose: () => void;
}) {
  const t = useT();
  const [name, setName] = useState(member?.name ?? "");
  const [role, setRole] = useState<Role>(member?.role ?? "staff");
  const [email, setEmail] = useState(member?.email ?? "");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [active, setActive] = useState(member?.active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const canPassword = PASSWORD_ROLES.includes(role);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await saveTeamMember({
        id: member?.id,
        name,
        role,
        email: canPassword ? email : "",
        password: canPassword ? password : "",
        pin,
        active,
      });
      if (res.ok) onClose();
      else setError(res.error);
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/40 p-4 sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="member-title" className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="member-title" className="text-lg font-semibold">
            {member ? t("Edit {name}", { name: member.name }) : <Tr text={"Add a person"} />}
          </h2>
          <button type="button" onClick={onClose} aria-label={t("Close")} className="rounded-md p-1 text-stone-400 hover:bg-stone-100">
            <X className="size-5" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Field label={t("Name")}>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus={!member} required />
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-stone-700"><Tr text={"Role"} /></legend>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {ROLES.map((r) => (
                <label
                  key={r}
                  className={cn(
                    "flex cursor-pointer gap-2 rounded-lg p-2.5 ring-1 ring-inset",
                    role === r ? "bg-brand-50 ring-brand-400" : "ring-stone-200 hover:bg-stone-50",
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={r}
                    checked={role === r}
                    onChange={() => setRole(r)}
                    className="mt-0.5 accent-brand-700"
                  />
                  <span>
                    <span className="block text-sm font-medium text-stone-900"><Tr text={ROLE_LABELS[r]} /></span>
                    <span className="block text-xs text-stone-500"><Tr text={ROLE_DESCRIPTIONS[r]} /></span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field
            label={member?.hasPin ? t("New PIN") : t("PIN")}
            hint={member?.hasPin ? t("Leave blank to keep their current PIN.") : t("4–6 digits. Tell them in person.")}
          >
            <input
              className={cn(inputClass, "w-40!")}
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          </Field>
          {canPassword && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("Email (optional)")}>
                <input className={inputClass} type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field
                label={member?.hasPassword ? t("New password") : t("Password")}
                hint={member?.hasPassword ? t("Leave blank to keep it.") : t("At least 10 characters.")}
              >
                <input
                  className={inputClass}
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            </div>
          )}
          {member && !isMe && (
            <label className="flex items-center gap-2 text-sm text-stone-700">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-brand-700" /><Tr text={"Active (can sign in)"} /></label>
          )}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"><Tr text={error} /></p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}><Tr text={"Cancel"} /></Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? <Tr text={"Saving…"} /> : member ? <Tr text={"Save"} /> : <Tr text={"Add person"} />}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
