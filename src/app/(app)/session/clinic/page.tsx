import type { Metadata } from "next";
import { ClinicDirectoryClient } from "@/features/deltamu/ClinicDirectoryClient";

export const metadata: Metadata = {
  title: "Algebraic Flaw Clinic",
};

export default function ClinicDirectoryPage() {
  return <ClinicDirectoryClient />;
}
