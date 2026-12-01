type Doc = { ownerId: string };
type Share = { userId: string };

export function canView(doc: Doc, shares: Share[], userId: string): boolean {
  return doc.ownerId === userId || shares.some((s) => s.userId === userId);
}

export function canEdit(doc: Doc, shares: Share[], userId: string): boolean {
  return canView(doc, shares, userId);
}

export function canManage(doc: Doc, userId: string): boolean {
  return doc.ownerId === userId;
}
