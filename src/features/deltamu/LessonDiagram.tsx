import { TeachVisual } from "@/features/stem/TeachVisual";
import type { TeachVisualSpec } from "@/features/stem/sampleLessons";

/** Centers an existing stem figure inside an archival Atelier illustration plate. */
export function LessonDiagram({ diagram }: { diagram: TeachVisualSpec }) {
  return (
    <div className="mt-3 flex w-full min-w-0 max-w-full justify-center landscape-compact:mt-1.5">
      <div
        data-testid="lesson-diagram-plate"
        className="flex w-full min-w-0 max-w-[380px] justify-center rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--hairline)_80%,transparent)] bg-[var(--shelf)] px-4 py-3 landscape-compact:px-3 landscape-compact:py-2 [&>svg]:mt-0 [&>svg]:h-auto [&>svg]:min-w-0 landscape-compact:[&_svg]:max-h-[144px]"
      >
        <TeachVisual visual={diagram} />
      </div>
    </div>
  );
}
