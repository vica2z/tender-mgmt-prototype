"use client";

import { usePathname } from "next/navigation";
import { useRole } from "@/components/RoleProvider";
import { PageHeader } from "@/components/PageHeader";
import { canSee, labelFor } from "@/lib/roles";
import { helpFor } from "@/lib/help";

export default function Placeholder() {
  const path = usePathname();
  const { role } = useRole();
  const found = helpFor(path);
  const title = found?.help.title ?? labelFor(path);

  if (role && !canSee(role.id, path)) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title={title} />
        <div className="card max-w-xl">
          <h2 className="text-xl font-semibold">Access denied</h2>
          <p className="mt-2 text-ink-soft">Your role ({role.name}) does not have access to this page. Click “i” to see which role does.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={title} subtitle={found?.help.purpose} />
      <div className="card text-ink-soft">
        This screen is built in step {found?.help.buildStep ?? "a later step"}. Click the “i” button to see its planned steps.
      </div>
    </div>
  );
}
