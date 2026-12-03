import Link from "next/link";

import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MomentPlayer } from "@/features/owner/moment-player";
import { ProofVideo } from "@/features/proof/proof-video";
import { categoryTone, farmTimeLabel } from "@/features/worker/format";
import { getTranslator } from "@/i18n/server";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { OwnerStory } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function StoriesPage({
  searchParams,
}: {
  searchParams?: Promise<{ play?: string; area?: string }>;
}) {
  await requireOwnerMe();
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const stories = await apiData<OwnerStory[]>("/api/v1/owner", { view: "stories" });
  const seconds = stories.reduce((sum, story) => sum + (story.durationSeconds ?? 0), 0);
  const play = query.play === "recap" || query.play === "story" ? query.play : null;

  return (
    <>
      {play ? <MomentPlayer stories={stories} mode={play} area={query.area} /> : null}
      <OwnerBackBar title={t("owner.stories.title")} />
      <OwnerMain>
        <p className="text-sm text-muted-foreground">{t("owner.stories.subtitle")}</p>
        <p className="text-sm font-semibold text-primary">
          {stories.length} {t("owner.recap.moments")} · {seconds} {t("owner.recap.seconds")}
        </p>
        {stories.length === 0 ? (
          <Card className="px-4 py-6">
            <p className="text-sm text-muted-foreground">{t("owner.activity.empty")}</p>
          </Card>
        ) : (
          <ul className="space-y-3">
            {stories.map((story) => (
              <li key={story.proofId}>
                <Link href={`/admin/board/${story.taskId}`} className="block">
                  <Card className="gap-0 overflow-hidden py-0">
                    <div className={`flex h-36 items-end px-4 py-3 ${categoryTone(story.categoryName)}`}>
                      <Badge variant="secondary" className="bg-card/80 text-card-foreground">
                        {story.phase === "BEFORE" ? t("owner.stories.before") : story.phase === "AFTER" ? t("owner.stories.after") : story.phase}
                      </Badge>
                    </div>
                    <div className="p-4">
                      <p className="font-semibold text-primary">{story.taskName}</p>
                      <p className="text-sm text-muted-foreground">
                        {story.workerName} · {farmTimeLabel(story.at)}
                      </p>
                      <ProofVideo
                        proofId={story.proofId}
                        controls
                        className="mt-3 aspect-video w-full rounded-xl bg-black object-cover"
                      />
                    </div>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </OwnerMain>
    </>
  );
}
