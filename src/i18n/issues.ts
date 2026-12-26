import type { ValidationIssue } from "../lib/types";
import type { MessageKey } from "./catalog";

const ISSUE_KEYS: Record<NonNullable<ValidationIssue["code"]>, MessageKey> = {
  titleRequired: "issueTitleRequired",
  noAuthor: "issueNoAuthor",
  authorMissingFamily: "issueAuthorMissingFamily",
  noYear: "issueNoYear",
  journalRecommended: "issueJournalRecommended",
  urlRecommended: "issueUrlRecommended",
  newspaperRecommended: "issueNewspaperRecommended",
  publisherRecommended: "issuePublisherRecommended",
};

export function issueMessageKey(issue: ValidationIssue): MessageKey {
  return ISSUE_KEYS[issue.code];
}
