import data from "../data/sizeitup.json";
import { basicMap, BASIC_PLACE } from "./basic";
import { cloneMap, newId, type MapDef, type MapPost } from "./mapdef";

/*
 * The built-in "Contoh Size It Up" map: Basic's school plan with the 8 sample posts from
 * src/data/sizeitup.json (estimate first, then calculate). Read-only like Basic; duplicate it to edit.
 */

export const SIZEITUP_ID = "sizeitup";

export function sizeItUpMap(): MapDef {
  const base = basicMap();
  return {
    ...base, id: SIZEITUP_ID, name: data.name,
    posts: cloneMap({ posts: data.posts } as unknown as MapDef).posts as MapPost[],
    place: { ...BASIC_PLACE },
  };
}

/** Ids of the read-only built-in maps. */
export const BUILT_IN_IDS = ["basic", SIZEITUP_ID];

/** A fresh editable copy of a built-in map (new id, unpublished). */
export function copyOfBuiltIn(m: MapDef, name: string): MapDef {
  return { ...cloneMap(m), id: newId("m-"), name: name.slice(0, 40), builtIn: undefined, published: false };
}
