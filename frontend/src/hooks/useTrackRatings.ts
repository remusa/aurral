import { useMemo } from "react";
import { useMutation, useMutationState, useQueries } from "@tanstack/react-query";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { trackFavoritesQuery, updateLibraryRatings } from "../utils/api/endpoints/library";
import { getApiErrorText } from "../utils/api/errors";
import { PAGE_SIZE, pageIds, type Track } from "./useTrackFavorites";
import type { RatingControl } from "../components/RatingStars";

type Change = { trackId: number; id: string; rating: number };

function ratingChange(variables: unknown): Change | null {
  if (
    !variables ||
    typeof variables !== "object" ||
    !("trackId" in variables) ||
    !("id" in variables) ||
    !("rating" in variables)
  ) {
    return null;
  }
  const { trackId, id, rating } = variables;
  return typeof trackId === "number" && typeof id === "string" && typeof rating === "number"
    ? { trackId, id, rating }
    : null;
}

export function useTrackRatings(tracks: readonly Track[], visible?: readonly number[]) {
  const { user } = useAuth();
  const toast = useToast();
  const pages = useMemo(() => pageIds(tracks), [tracks]);
  const selected = visible?.map((index) => pages[Math.floor(index / PAGE_SIZE)]) ?? pages;
  const queries = [...new Set(selected)].flatMap((ids) =>
    ids ? [trackFavoritesQuery(user?.id, ids)] : [],
  );
  const results = useQueries({ queries });
  const mutationKey = ["library-rating", user?.id];
  const pending = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: ({ state }) => ratingChange(state.variables),
  });
  const { mutateAsync } = useMutation({
    mutationKey,
    mutationFn: ({ trackId, id, rating }: Change) => updateLibraryRatings(trackId, id, rating),
  });

  return (track: Track): RatingControl | null => {
    const trackId = Number(track.libraryTrackId);
    if (!Number.isSafeInteger(trackId) || trackId <= 0) return null;
    const page = results.findIndex(({ data }) => data?.[trackId]);
    const entry = results[page]?.data?.[trackId];
    if (!entry) return null;
    const saving = pending.find((change) => change?.trackId === trackId);
    return {
      value: saving?.rating ?? entry.rating ?? 0,
      pending: Boolean(saving),
      onChange: (rating) => {
        if (saving || rating === (entry.rating ?? 0)) return;
        void mutateAsync({ trackId, id: entry.id, rating }).catch((error: unknown) => {
          toast.showError(
            `Couldn’t update the rating for ${track.title || "this track"}. ${
              getApiErrorText(error, "message") || "Try again."
            }`,
          );
        });
      },
    };
  };
}
