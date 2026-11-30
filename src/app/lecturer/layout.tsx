import React from "react";
import { RoleGuard } from "@/components/RoleGuard";

export default function LecturerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard allow="lecturer">{children}</RoleGuard>;
}

