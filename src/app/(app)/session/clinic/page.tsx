import type { Metadata } from "next";
import { ClinicPlayer } from "@/features/deltamu/ClinicPlayer";

export const metadata: Metadata = {
  title: "Algebraic Flaw Clinic",
};

export default function ClinicDirectoryPage() {
  return <ClinicPlayer />;
}
