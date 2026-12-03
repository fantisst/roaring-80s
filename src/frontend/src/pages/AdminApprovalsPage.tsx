import type { UserApprovalInfo } from "@/backend";
import {
  ApprovalStatus,
  useAccess,
  useApprovals,
  useRemoveApproval,
  useSetApproval,
} from "@/hooks/useAccess";
import { Check, RotateCcw, ShieldAlert, X } from "lucide-react";
import { useState } from "react";

const STATUS_STYLE: Record<ApprovalStatus, string> = {
  [ApprovalStatus.pending]: "border-warning text-warning",
  [ApprovalStatus.approved]: "border-success text-success",
  [ApprovalStatus.rejected]: "border-destructive text-destructive",
};

const STATUS_LABEL: Record<ApprovalStatus, string> = {
  [ApprovalStatus.pending]: "Pending",
  [ApprovalStatus.approved]: "Approved",
  [ApprovalStatus.rejected]: "Rejected",
};

const ACTION_BASE =
  "label-mono inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border-2 px-3 py-2 transition-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9";
const APPROVE_CLASS = `${ACTION_BASE} border-success text-success hover:bg-success hover:text-success-foreground`;
const REJECT_CLASS = `${ACTION_BASE} border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground`;
const RESET_CLASS = `${ACTION_BASE} border-accent text-accent hover:bg-accent hover:text-accent-foreground`;

function Notice({
  ocid,
  title,
  children,
}: {
  ocid: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-ocid={ocid}
      className="rounded-sm border-2 border-border bg-card px-6 py-10 text-center"
    >
      <h2 className="font-display text-2xl font-black text-foreground">
        {title}
      </h2>
      <div className="mt-2 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

function ApplicantRow({
  info,
  index,
  busy,
  onSet,
  onReset,
}: {
  info: UserApprovalInfo;
  index: number;
  busy: boolean;
  onSet: (info: UserApprovalInfo, status: ApprovalStatus) => void;
  onReset: (info: UserApprovalInfo) => void;
}) {
  const status = info.status;
  return (
    <li
      data-ocid={`admin.item.${index}`}
      className="flex flex-col gap-3 border-b border-border p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0 flex-1">
        <p className="label-mono text-muted-foreground">Principal</p>
        <p className="break-all font-mono text-sm text-foreground">
          {info.principal.toText()}
        </p>
      </div>
      <span
        className={`label-mono w-fit shrink-0 rounded-sm border-2 px-2 py-1 ${STATUS_STYLE[status]}`}
      >
        {STATUS_LABEL[status]}
      </span>
      <div className="flex shrink-0 flex-wrap gap-2">
        {status !== ApprovalStatus.approved && (
          <button
            type="button"
            data-ocid={`admin.approve_button.${index}`}
            className={APPROVE_CLASS}
            disabled={busy}
            onClick={() => onSet(info, ApprovalStatus.approved)}
          >
            <Check className="size-4" aria-hidden="true" />
            Approve
          </button>
        )}
        {status !== ApprovalStatus.rejected && (
          <button
            type="button"
            data-ocid={`admin.reject_button.${index}`}
            className={REJECT_CLASS}
            disabled={busy}
            onClick={() => onSet(info, ApprovalStatus.rejected)}
          >
            <X className="size-4" aria-hidden="true" />
            Reject
          </button>
        )}
        {status === ApprovalStatus.rejected && (
          <button
            type="button"
            data-ocid={`admin.reset_button.${index}`}
            className={RESET_CLASS}
            disabled={busy}
            onClick={() => onReset(info)}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </li>
  );
}

export default function AdminApprovalsPage() {
  const access = useAccess();
  const isAdmin = access.state === "admin";
  const approvals = useApprovals(isAdmin);
  const setApproval = useSetApproval();
  const removeApproval = useRemoveApproval();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = (id: string, task: () => Promise<unknown>) => {
    setBusyId(id);
    setActionError(null);
    task()
      .catch((err: unknown) => {
        setActionError(
          err instanceof Error ? err.message : "That action failed.",
        );
      })
      .finally(() => setBusyId(null));
  };

  const handleSet = (info: UserApprovalInfo, status: ApprovalStatus) =>
    run(info.principal.toText(), () =>
      setApproval.mutateAsync({ user: info.principal, status }),
    );
  const handleReset = (info: UserApprovalInfo) =>
    run(info.principal.toText(), () =>
      removeApproval.mutateAsync(info.principal),
    );

  let content: React.ReactNode;
  if (access.state === "loading") {
    content = (
      <div
        data-ocid="admin.loading_state"
        className="space-y-3"
        aria-busy="true"
      >
        {["a", "b", "c"].map((id) => (
          <div
            key={id}
            className="h-20 animate-pulse rounded-sm border-2 border-border bg-muted"
          />
        ))}
      </div>
    );
  } else if (!isAdmin) {
    content = (
      <div data-ocid="admin.unauthorized_state">
        <Notice ocid="admin.error_state" title="Not authorised">
          <ShieldAlert
            className="mx-auto mb-3 size-8 text-destructive"
            aria-hidden="true"
          />
          {access.isSignedIn
            ? "This page is for administrators only. Your account does not have admin access."
            : "Sign in with an administrator account to review access requests."}
        </Notice>
      </div>
    );
  } else if (approvals.isPending) {
    content = (
      <div
        data-ocid="admin.loading_state"
        className="space-y-3"
        aria-busy="true"
      >
        {["a", "b", "c"].map((id) => (
          <div
            key={id}
            className="h-20 animate-pulse rounded-sm border-2 border-border bg-muted"
          />
        ))}
      </div>
    );
  } else if (approvals.isError) {
    content = (
      <Notice ocid="admin.error_state" title="Could not load applicants">
        <p>
          {approvals.error instanceof Error
            ? approvals.error.message
            : "Something went wrong."}
        </p>
        <button
          type="button"
          data-ocid="admin.retry_button"
          className={`${RESET_CLASS} mt-4`}
          onClick={() => void approvals.refetch()}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Try again
        </button>
      </Notice>
    );
  } else if (approvals.data.length === 0) {
    content = (
      <Notice ocid="admin.empty_state" title="No applicants yet">
        When someone signs in and asks for access, they will appear here.
      </Notice>
    );
  } else {
    content = (
      <ul
        data-ocid="admin.list"
        className="overflow-hidden rounded-sm border-2 border-border bg-card"
      >
        {approvals.data.map((info, i) => (
          <ApplicantRow
            key={info.principal.toText()}
            info={info}
            index={i + 1}
            busy={busyId === info.principal.toText()}
            onSet={handleSet}
            onReset={handleReset}
          />
        ))}
      </ul>
    );
  }

  return (
    <section
      data-ocid="admin.page"
      className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14"
    >
      <p className="label-mono text-accent">Admin console</p>
      <h1 className="font-display mt-2 text-4xl font-black neon-text-cyan sm:text-5xl">
        Approvals
      </h1>
      {isAdmin && (
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          Approve people to let them print posters, or reject them to keep the
          press closed.
        </p>
      )}
      <div className="rainbow-stripe my-6 h-1.5 w-full" aria-hidden="true" />
      {actionError && (
        <p
          role="alert"
          data-ocid="admin.error_state"
          className="mb-4 rounded-sm border-2 border-destructive bg-card px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </p>
      )}
      {content}
    </section>
  );
}
