// The tags and their item assignments.

import { Tags } from "clipper-native";
import type { TagItem, TaggedItem } from "clipper-native";
import { app } from "../signals";

export const tagActions = {
  readTags(): void {
    app.shared.tags = Tags.readEntries();
  },

  readTaggedItems(): void {
    app.shared.taggedItems = Tags.readItems() as TaggedItem[];
  },

  readItemTags(itemKind: string, itemId: string): TagItem[] {
    return Tags.readItemTags(itemKind, itemId);
  },

  async createTag(tag: string, kind = "slate"): Promise<TagItem | undefined> {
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

  setItemTags(itemKind: string, itemId: string, tagIds: string[]): void {
    Tags.setItemTags(itemKind, itemId, tagIds);
  },
};
