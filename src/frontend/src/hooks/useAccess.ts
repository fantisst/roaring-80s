import { ApprovalStatus, createActor } from "@/backend";
import { useActor, useInternetIdentity } from "@caffeineai/core-infrastructure";
import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

export type AccessState =
  | "loading"
  | "signedOut"
  | "awaitingApproval"
  | "approved"
  | "admin";

export interface Access {
  state: AccessState;
  /** Signed in with Internet Identity (not anonymous). */
  isSignedIn: boolean;
  isAdmin: boolean;
  /** Approved members and admins may print posters. */
  canPrint: boolean;
  principalText: string | undefined;
}

// Principals that already asked for approval in this session (shared by all hook instances).
const requestedApproval = new Set<string>();

export function usePrincipalText(): string | undefined {
  const { identity } = useInternetIdentity();
  return identity && !identity.getPrincipal().isAnonymous()
    ? identity.getPrincipal().toText()
    : undefined;
}

export function useAccess(): Access {
  const { actor, isFetching } = useActor(createActor);
  const { isInitializing } = useInternetIdentity();
  const queryClient = useQueryClient();
  const principalText = usePrincipalText();
  const enabled = !!actor && !isFetching && !!principalText;

  const adminQuery = useQuery({
    queryKey: ["access", "admin", principalText],
    queryFn: async () => (actor ? actor.isCallerAdmin() : false),
    enabled,
    retry: false,
  });

  const approvedQuery = useQuery({
    queryKey: ["access", "approved", principalText],
    queryFn: async () => (actor ? actor.isCallerApproved() : false),
    enabled,
    retry: false,
    refetchInterval: (query) => (query.state.data === false ? 8000 : false),
  });

  const adminData = adminQuery.data;
  const approvedData = approvedQuery.data;

  // A signed-in new user asks for approval once, automatically.
  useEffect(() => {
    if (!actor || !principalText) return;
    if (adminData !== false || approvedData !== false) return;
    if (requestedApproval.has(principalText)) return;
    requestedApproval.add(principalText);
    actor
      .requestApproval()
      .catch(() => undefined)
      .finally(() => {
        void queryClient.invalidateQueries({
          queryKey: ["access", "approved", principalText],
        });
      });
  }, [actor, principalText, adminData, approvedData, queryClient]);

  const isAdmin = adminData === true;
  const isApproved = approvedData === true;

  let state: AccessState;
  if (isInitializing) {
    state = "loading";
  } else if (!principalText) {
    state = "signedOut";
  } else if (isAdmin) {
    state = "admin";
  } else if (isApproved) {
    state = "approved";
  } else if (!enabled || adminQuery.isPending || approvedQuery.isPending) {
    state = "loading";
  } else {
    state = "awaitingApproval";
  }

  return {
    state,
    isSignedIn: !!principalText,
    isAdmin,
    canPrint: state === "admin" || state === "approved",
    principalText,
  };
}

export function useApprovals(enabledByRole: boolean) {
  const { actor, isFetching } = useActor(createActor);
  const principalText = usePrincipalText();
  return useQuery({
    queryKey: ["approvals", principalText],
    queryFn: async () => (actor ? actor.listApprovals() : []),
    enabled: !!actor && !isFetching && !!principalText && enabledByRole,
  });
}

export function useSetApproval() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: { user: Principal; status: ApprovalStatus }) => {
      if (!actor) throw new Error("Backend is not ready");
      await actor.setApproval(args.user, args.status);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["approvals"] });
    },
  });
}

export function useRemoveApproval() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (user: Principal) => {
      if (!actor) throw new Error("Backend is not ready");
      await actor.removeApproval(user);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["approvals"] });
    },
  });
}

export { ApprovalStatus };
