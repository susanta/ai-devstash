"use server";

import { NOT_SIGNED_IN_ERROR } from "@/lib/actions/results";
import { getSessionUserId } from "@/lib/auth/session";
import { getCollections } from "@/lib/db/collections";
import { getSearchItems } from "@/lib/db/items";
import type { ActionResult } from "@/types/action-result";
import type { SearchData } from "@/types/search";

export type SearchDataResult = ActionResult<SearchData>;

const LOAD_SEARCH_ERROR = "Could not load search. Please try again.";

/** The signed-in user's items and collections for the command palette, filtered in the browser. */
export async function getSearchData(): Promise<SearchDataResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  try {
    const [items, collections] = await Promise.all([getSearchItems(userId), getCollections(userId)]);
    return {
      success: true,
      data: {
        items,
        collections: collections.map(({ id, name, itemCount }) => ({ id, name, itemCount })),
      },
    };
  } catch (error) {
    console.error("Loading search data failed", error);
    return { success: false, error: LOAD_SEARCH_ERROR };
  }
}
