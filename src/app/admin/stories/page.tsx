import Link from "next/link";

import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { categoryTone, farmTimeLabel } from "@/features/worker/format";
import { getTranslator } from "@/i18n/server";
import { requireOwnerPage } from "@/server/owner/guard";
import { listOwnerStories } from "@/server/owner/service";

export const revalidate = 0;

export default async function StoriesPage() {
  await requireOwnerPage();
  const t = await getTranslator();
  const stories = await listOwnerStories();
  const seconds = stories.reduce((sum, story) => sum + (story.durationSeconds ?? 0), 0);

  return (
    <>
      <OwnerBackBar title={t("owner.stories.title")} />
      <OwnerMain>
        <p className="text-sm text-[#5c675c]">{t("owner.stories.subtitle")}</p>
        <p className="text-sm font-semibold text-[#214b3a]">
          {stories.length} {t("owner.recap.moments")} · {seconds} {t("owner.recap.seconds")}
        </p>
        {stories.length === 0 ? (
          <p className="rounded-2xl bg-[#fffdf7] px-4 py-6 text-sm text-[#5c675c]">{t("owner.activity.empty")}</p>
        ) : (
          <ul className="space-y-3">
            {stories.map((story) => (
              <li key={story.proofId}>
                <Link href={`/admin/board/${story.taskId}`} className="block overflow-hidden rounded-[1.4rem] bg-[#fffdf7] shadow-sm">
                  <div className={`flex h-36 items-end px-4 py-3 ${categoryTone(story.categoryName)}`}>
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold">
                      {story.phase === "BEFORE" ? t("owner.stories.before") : story.phase === "AFTER" ? t("owner.stories.after") : story.phase}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="font-semibold text-[#214b3a]">{story.taskName}</p>
                    <p className="text-sm text-[#5c675c]">
                      {story.workerName} · {farmTimeLabel(story.at)}
                    </p>
                    <video
                      className="mt-3 aspect-video w-full rounded-xl bg-black object-cover"
                      controls
                      playsInline
                      src={`/api/proofs/${story.proofId}/media`}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </OwnerMain>
    </>
  );
}
