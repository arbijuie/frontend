import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { hasRuntimeAuth } from "../api/config";
import {
  fetchMyTelegramSubscription,
  updateMyTelegramSubscription,
  type TelegramSubscriptionMeResponse,
} from "../api/telegram-subscriptions";

export const TELEGRAM_SUBSCRIPTION_QUERY_KEY = ["telegram-subscription-me"] as const;

interface UseTelegramSubscriptionOptions {
  enabled?: boolean;
}

export function useTelegramSubscription(options: UseTelegramSubscriptionOptions = {}) {
  const enabled = options.enabled ?? hasRuntimeAuth();
  const query = useQuery<TelegramSubscriptionMeResponse, Error>({
    queryKey: TELEGRAM_SUBSCRIPTION_QUERY_KEY,
    queryFn: fetchMyTelegramSubscription,
    enabled,
    staleTime: 30_000,
    retry: false,
  });

  const data = query.data ?? null;

  return {
    data,
    error: query.error instanceof Error ? query.error.message : null,
    loading: enabled && query.isLoading,
    fetching: query.isFetching,
    refetch: query.refetch,
    available: Boolean(data?.available),
    canManage: Boolean(data?.can_manage),
    subscribed: Boolean(data?.subscribed),
  };
}

export function useUpdateTelegramSubscription() {
  const queryClient = useQueryClient();

  return useMutation<TelegramSubscriptionMeResponse, Error, boolean>({
    mutationFn: updateMyTelegramSubscription,
    onSuccess: (updated) => {
      queryClient.setQueryData(TELEGRAM_SUBSCRIPTION_QUERY_KEY, updated);
    },
  });
}
