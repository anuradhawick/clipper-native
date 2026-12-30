// The tags and their item assignments.

import { Tags } from "clipper-native";
import { live } from "../signals";
import type { TagEntry, TaggedItem, TaggedItemKind } from "../types";

export const tagActions = {
  readTags(): void {
    const tags = JSON.parse(Tags.readEntries()) as TagEntry[];
    live.tags.set(tags);
  },

  readTaggedItems(): void {
    const taggedItems = JSON.parse(Tags.readItems()) as TaggedItem[];
    live.taggedItems.set(taggedItems);
  },

  readItemTags(itemKind: TaggedItemKind, itemId: string): TagEntry[] {
    return JSON.parse(Tags.readItemTags(itemKind, itemId)) as TagEntry[];
  },

  async createTag(tag: string, kind = "slate"): Promise<TagEntry | undefined> {
    const trimmedTag = tag.trim();
    if (!trimmedTag) {
      return undefined;
    }
    const savedTag = JSON.parse(
      Tags.createEntry(crypto.randomUUID(), trimmedTag, kind),
    ) as TagEntry;
    live.tags.update((tags) => [
      savedTag,
      ...tags.filter((item) => item.id !== savedTag.id),
    ]);
    return savedTag;
  },

  updateTag(id: string, tag: string, kind: string): void {
    const trimmedTag = tag.trim();
    if (!trimmedTag) {
      return;
    }
    const savedTag = JSON.parse(
      Tags.updateEntry(id, trimmedTag, kind),
    ) as TagEntry;
    live.tags.update((tags) =>
      tags.map((item) => (item.id === id ? savedTag : item)),
    );
  },

  deleteTag(id: string): void {
    Tags.deleteOne(id);
    live.tags.update((tags) => tags.filter((item) => item.id !== id));
  },

  setItemTags(
    itemKind: TaggedItemKind,
    itemId: string,
    tagIds: string[],
  ): void {
    Tags.setItemTags(itemKind, itemId, tagIds);
  },
};