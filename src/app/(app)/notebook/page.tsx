import type { Metadata } from "next";
import { NotebookClient } from "./NotebookClient";

export const metadata: Metadata = {
  title: "Study Notes",
};

export default function NotebookPage() {
  return <NotebookClient />;
}
