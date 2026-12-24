import type { Metadata } from "next";
import { MultistepPlayer } from "@/features/deltamu/MultistepPlayer";

export const metadata: Metadata = {
  title: "Multi-Step Practice",
};

export default function MultistepAutoPage() {
  return <MultistepPlayer />;
}
