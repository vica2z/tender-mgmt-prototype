"use client";

import { useRole } from "@/components/RoleProvider";
import { PageHeader } from "@/components/PageHeader";

export default function HomePage() {
  const { role } = useRole();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={`Welcome, ${role?.person.split(" ")[0] ?? ""}`} subtitle={role?.name} />
      <div className="card text-ink-soft">
        The home page (search, quick links, tasks and pipeline) is built in step 3. Click the “i” button for this screen’s steps.
      </div>
    </div>
  );
}
