"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { IconCheck, IconChevronRight, IconPlus, IconTasks } from "@/components/icons";
import { EmptyState } from "@/components/layout/empty-state";
import { Panel } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { PendingButton } from "@/components/ui/pending-button";
import { Modal } from "@/components/ui/modal";
import { ProofVideo } from "@/features/proof/proof-video";
import {
  deleteCategoryAction,
  deleteTaskInstanceAction,
  deleteTemplateAction,
  setTemplateActiveAction,
} from "@/features/tasks/actions";
import {
  CategoryForm,
  CreateCategoryForm,
  CreateTemplateForm,
  TemplateForm,
  type TemplateFormValues,
} from "@/features/tasks/forms";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

export type AdminTodayTask = {
  id: string;
  name: string;
  instructions: string | null;
  categoryName: string;
  status: string;
  dueStartAt: string;
  dueEndAt: string;
  proofType: string;
  timeWindow: string;
  proofId: string | null;
};

export type AdminTemplateRow = TemplateFormValues & {
  categoryName: string;
  isActive: boolean;
  horizonWeeks: number;
};

type WorkspaceModal =
  | { type: "create-category" }
  | { type: "create-template" }
  | { type: "edit-category"; category: { id: string; name: string; code: string } }
  | { type: "edit-template"; template: AdminTemplateRow }
  | null;

function statusLabel(t: (key: string) => string, status: string) {
  const key = `status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

function isCompletedStatus(status: string) {
  return ["COMPLETED", "VERIFIED", "SUBMITTED"].includes(status);
}

function DeleteButton({
  action,
  confirmMessage,
  label,
  name,
  value,
  iconOnly = false,
}: {
  action: (formData: FormData) => void | Promise<void>;
  confirmMessage: string;
  label: string;
  name: string;
  value: string;
  iconOnly?: boolean;
}) {
  const t = useT();
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      <input type="hidden" name={name} value={value} />
      <PendingButton
        type="submit"
        size={iconOnly ? "icon" : "sm"}
        variant="outline"
        aria-label={label}
        title={label}
        pendingLabel={iconOnly ? null : t("common.deleting")}
        className={cn(
          "border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive",
          iconOnly && "size-7 rounded-md",
        )}
      >
        <Trash2 className="size-3.5" />
        {iconOnly ? null : label}
      </PendingButton>
    </form>
  );
}

function TodayTaskRow({
  task,
  compact = false,
}: {
  task: AdminTodayTask;
  compact?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <>
      <li
        className={cn(
          "flex items-center gap-3 px-4 py-3 sm:px-6",
          compact && "bg-secondary/15",
        )}
      >
        {compact ? (
          <IconCheck className="size-5 shrink-0 text-primary" aria-hidden />
        ) : (
          <IconTasks className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{task.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {task.categoryName} · {statusLabel(t, task.status)} · {task.timeWindow}
          </p>
          {!compact && task.proofType === "VIDEO" && !task.proofId ? (
            <p className="mt-0.5 text-xs text-accent-foreground dark:text-accent">
              {t("admin.tasks.proofPending")}
            </p>
          ) : null}
          {!compact && task.proofId ? (
            <p className="mt-0.5 text-xs font-medium text-primary">{t("admin.tasks.proofReady")}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
            {t("admin.tasks.viewTask")}
          </Button>
          <DeleteButton
            action={deleteTaskInstanceAction}
            confirmMessage={t("admin.tasks.confirmDeleteTask", { name: task.name })}
            label={t("common.delete")}
            name="taskId"
            value={task.id}
          />
        </div>
      </li>

      <Modal open={open} onClose={() => setOpen(false)} title={task.name} size="sheet">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {task.categoryName} · {statusLabel(t, task.status)} · {task.timeWindow}
          </p>
          {task.instructions ? (
            <p className="text-sm leading-relaxed text-foreground/85">{task.instructions}</p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("admin.tasks.noInstructions")}</p>
          )}

          {task.proofId ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary/80">
                {t("proof.watch")}
              </p>
              <ProofVideo
                proofId={task.proofId}
                controls
                className="aspect-video w-full rounded-lg bg-black object-contain"
              />
            </div>
          ) : task.proofType === "VIDEO" ? (
            <p className="text-sm text-muted-foreground">{t("admin.tasks.proofPending")}</p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("admin.tasks.noProofRequired")}</p>
          )}

          <DeleteButton
            action={deleteTaskInstanceAction}
            confirmMessage={t("admin.tasks.confirmDeleteTask", { name: task.name })}
            label={t("admin.tasks.deleteTaskButton")}
            name="taskId"
            value={task.id}
          />
        </div>
      </Modal>
    </>
  );
}

function CompletedTodaySection({ tasks }: { tasks: AdminTodayTask[] }) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-t border-border/60">
      <Button
        type="button"
        variant="ghost"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="h-auto w-full justify-between gap-3 whitespace-normal rounded-none px-4 py-3 text-left font-normal sm:px-6"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary/80">
            {t("admin.tasks.completedHeading", { count: tasks.length })}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {tasks.length === 0
              ? t("admin.tasks.completedEmpty")
              : t("admin.tasks.completedSummary", { count: tasks.length })}
          </p>
        </div>
        <IconChevronRight
          className={cn(
            "size-5 shrink-0 text-muted-foreground transition-transform duration-200",
            expanded && "rotate-90",
          )}
          aria-hidden
        />
      </Button>
      {expanded && tasks.length > 0 ? (
        <ul className="divide-y divide-border/40 border-t border-border/40">
          {tasks.map((task) => (
            <TodayTaskRow key={task.id} task={task} compact />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function AdminTasksWorkspace({
  categories,
  templates,
  employees,
  todayTasks,
  farmDate,
  templatePrereqHint,
}: {
  categories: { id: string; name: string; code: string }[];
  templates: AdminTemplateRow[];
  employees: { userId: string; displayName: string; employeeCode: string }[];
  todayTasks: AdminTodayTask[];
  farmDate: string;
  templatePrereqHint: string;
}) {
  const t = useT();
  const [modal, setModal] = useState<WorkspaceModal>(null);

  const { openTasks, completedTasks } = useMemo(() => {
    const open: AdminTodayTask[] = [];
    const completed: AdminTodayTask[] = [];
    for (const task of todayTasks) {
      if (isCompletedStatus(task.status)) completed.push(task);
      else open.push(task);
    }
    return { openTasks: open, completedTasks: completed };
  }, [todayTasks]);

  const canCreateTemplate = categories.length > 0 && employees.length > 0;
  const closeModal = () => setModal(null);

  return (
    <div className="space-y-6">
      <Panel className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold">{t("admin.tasks.setupHeading")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("admin.tasks.setupHint")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setModal({ type: "create-category" })}
          >
            <IconPlus className="size-4" />
            {t("admin.tasks.addCategoryButton")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!canCreateTemplate}
            onClick={() => setModal({ type: "create-template" })}
          >
            <IconPlus className="size-4" />
            {t("admin.tasks.addTemplateButton")}
          </Button>
        </div>
      </Panel>

      {!canCreateTemplate ? (
        <EmptyState title={t("admin.tasks.emptyTemplatePrereqTitle")} hint={templatePrereqHint} />
      ) : null}

      {categories.length > 0 ? (
        <Panel>
          <h2 className="mb-3 font-display text-lg font-semibold">
            {t("admin.tasks.categoriesHeading", { count: categories.length })}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <li
                key={c.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border/50 bg-secondary/30 py-1.5 pl-3 pr-1.5 text-sm"
              >
                <span>
                  {c.name} <span className="text-primary/80">({c.code})</span>
                </span>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label={t("common.edit")}
                  title={t("common.edit")}
                  className="size-7 rounded-md"
                  onClick={() => setModal({ type: "edit-category", category: c })}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <DeleteButton
                  action={deleteCategoryAction}
                  confirmMessage={t("admin.tasks.confirmDeleteCategory", { name: c.name })}
                  label={t("common.delete")}
                  name="categoryId"
                  value={c.id}
                  iconOnly
                />
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <Panel className="!p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.tasks.templatesHeading", { count: templates.length })}
          </h2>
        </div>
        {templates.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title={t("admin.tasks.emptyTemplatesTitle")}
              hint={t("admin.tasks.emptyTemplatesHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {templates.map((template) => (
              <li
                key={template.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{template.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("admin.tasks.templateMetaActive", {
                      categoryName: template.categoryName,
                      status: template.isActive ? t("common.active") : t("common.inactive"),
                      weeks: template.horizonWeeks,
                    })}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <form action={setTemplateActiveAction}>
                    <input type="hidden" name="templateId" value={template.id} />
                    <input
                      type="hidden"
                      name="isActive"
                      value={template.isActive ? "0" : "1"}
                    />
                    <PendingButton
                      type="submit"
                      size="sm"
                      variant={template.isActive ? "secondary" : "default"}
                      pendingLabel={t("common.saving")}
                    >
                      {template.isActive ? t("common.deactivate") : t("common.activate")}
                    </PendingButton>
                  </form>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setModal({ type: "edit-template", template })}
                  >
                    <Pencil className="size-3.5" />
                    {t("common.edit")}
                  </Button>
                  <DeleteButton
                    action={deleteTemplateAction}
                    confirmMessage={t("admin.tasks.confirmDeleteTemplate", {
                      name: template.name,
                    })}
                    label={t("common.delete")}
                    name="templateId"
                    value={template.id!}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="!p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.tasks.todayHeading", {
              farmDate,
              count: todayTasks.length,
            })}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("admin.tasks.todayOpenSummary", {
              open: openTasks.length,
              completed: completedTasks.length,
            })}
          </p>
        </div>

        {todayTasks.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState title={t("admin.tasks.emptyTodayTitle")} hint={t("admin.tasks.emptyTodayHint")} />
          </div>
        ) : (
          <>
            {openTasks.length === 0 ? (
              <div className="px-4 py-5 sm:px-6">
                <p className="text-sm text-muted-foreground">{t("admin.tasks.allCaughtUp")}</p>
              </div>
            ) : (
              <ul className="divide-y divide-border/50">
                {openTasks.map((task) => (
                  <TodayTaskRow key={task.id} task={task} />
                ))}
              </ul>
            )}
            <CompletedTodaySection tasks={completedTasks} />
          </>
        )}
      </Panel>

      <Modal
        open={modal?.type === "create-category"}
        onClose={closeModal}
        title={t("admin.tasks.addCategoryHeading")}
        size="sheet"
      >
        <CreateCategoryForm onSuccess={closeModal} />
      </Modal>

      <Modal
        open={modal?.type === "edit-category"}
        onClose={closeModal}
        title={t("admin.tasks.editCategoryHeading")}
        size="sheet"
      >
        {modal?.type === "edit-category" ? (
          <CategoryForm
            key={modal.category.id}
            category={modal.category}
            onSuccess={closeModal}
          />
        ) : null}
      </Modal>

      <Modal
        open={modal?.type === "create-template"}
        onClose={closeModal}
        title={t("admin.tasks.addTemplateHeading")}
        size="sheet"
      >
        {canCreateTemplate ? (
          <CreateTemplateForm
            categories={categories}
            employees={employees}
            onSuccess={closeModal}
          />
        ) : (
          <EmptyState title={t("admin.tasks.emptyTemplatePrereqTitle")} hint={templatePrereqHint} />
        )}
      </Modal>

      <Modal
        open={modal?.type === "edit-template"}
        onClose={closeModal}
        title={t("admin.tasks.editTemplateHeading")}
        size="sheet"
      >
        {modal?.type === "edit-template" ? (
          <TemplateForm
            key={modal.template.id}
            categories={categories}
            employees={employees}
            template={modal.template}
            onSuccess={closeModal}
          />
        ) : null}
      </Modal>
    </div>
  );
}
