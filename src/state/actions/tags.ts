// The tags and their item assignments. Mutations go to Rust and the mirrors
// update from the `tags_updated` / `tag_items_updated` events — no local
// patches here.

import { Tags } from "clipper-native";
import type { TagItem } from "clipper-native";
import { app } from "../signals";

export const tagActions = {
  readTags(): void {
    app.shared.tags = Tags.readEntries();
  },

  readTaggedItems(): void {
    app.shared.taggedItems = Tags.readItems();
  },

  createTag(tag: string, kind = "slate"): TagItem | undefined {
    const trimmedTag = tag.trim();
    if (!trimmedTag) {
      return undefined;
    }
    return Tags.createEntry(crypto.randomUUID(), trimmedTag, kind);
  },

  updateTag(id: string, tag: string, kind: string): void {
    const trimmedTag = tag.trim();
    if (!trimmedTag) {
      return;
    }
    Tags.updateEntry(id, trimmedTag, kind);
  },

  deleteTag(id: string): void {
    Tags.deleteOne(id);
  },

  setItemTags(itemKind: string, itemId: string, tagIds: string[]): void {
    Tags.setItemTags(itemKind, itemId, tagIds);
  },
};
