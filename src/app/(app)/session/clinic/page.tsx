import type { Metadata } from "next";
import { ClinicDirectoryClient } from "@/features/deltamu/ClinicDirectoryClient";

export const metadata: Metadata = {
  title: "Spot the Mistake",
};

export default function ClinicDirectoryPage() {
  return <ClinicDirectoryClient />;
}
