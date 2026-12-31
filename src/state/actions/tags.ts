// The tags and their item assignments.

import { Tags } from "clipper-native";
import { app } from "../signals";
import type { TagEntry, TaggedItem, TaggedItemKind } from "../types";

export const tagActions = {
  readTags(): void {
    app.shared.tags = Tags.readEntries();
  },

  readTaggedItems(): void {
    app.shared.taggedItems = Tags.readItems() as TaggedItem[];
  },

  readItemTags(itemKind: TaggedItemKind, itemId: string): TagEntry[] {
    return Tags.readItemTags(itemKind, itemId);
  },

  async createTag(tag: string, kind = "slate"): Promise<TagEntry | undefined> {
    const trimmedTag = tag.trim();
    if (!trimmedTag) {
      return undefined;
    }
    const savedTag = Tags.createEntry(crypto.randomUUID(), trimmedTag, kind);
    app.shared.tags = [
      savedTag,
      ...app.shared.tags.filter((item) => item.id !== savedTag.id),
    ];
    return savedTag;
  },

  updateTag(id: string, tag: string, kind: string): void {
    const trimmedTag = tag.trim();
    if (!trimmedTag) {
      return;
    }
    const savedTag = Tags.updateEntry(id, trimmedTag, kind);
    app.shared.tags = app.shared.tags.map((item) =>
      item.id === id ? savedTag : item,
    );
  },

  deleteTag(id: string): void {
    Tags.deleteOne(id);
    app.shared.tags = app.shared.tags.filter((item) => item.id !== id);
  },

  setItemTags(
    itemKind: TaggedItemKind,
    itemId: string,
    tagIds: string[],
  ): void {
    Tags.setItemTags(itemKind, itemId, tagIds);
  },
};
