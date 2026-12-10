"use client";

import { useRole } from "@/components/RoleProvider";

export default function HomePage() {
  const { role } = useRole();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="page-title">Welcome, {role?.person.split(" ")[0]}</h1>
      <div className="card text-ink-soft">The home page (search, quick links, tasks and pipeline) is built in step 3.</div>
    </div>
  );
}
