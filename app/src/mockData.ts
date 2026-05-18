// Mock data that powers the UI on first launch. In the real app this would
// come from local storage and the actual transcription pipeline.

import type { DictionaryEntry, Snippet, Transcription } from "./types";

export const transcriptions: Transcription[] = [
  {
    id: "t1",
    kind: "code",
    language: "typescript",
    text: "function reverseString(s: string): string {\n  return s.split('').reverse().join('');\n}",
    app: "VS Code",
    time: "2:14 PM",
    bucket: "today",
  },
  {
    id: "t2",
    kind: "prose",
    text: "Hey team, quick update on the launch — we're tracking ahead of schedule on the API integration, but I want to flag a small concern about rate limits in production.",
    app: "Slack",
    time: "1:58 PM",
    bucket: "today",
  },
  {
    id: "t3",
    kind: "code",
    language: "javascript",
    text: "const handleSubmit = async (e) => {\n  e.preventDefault();\n  await api.post('/login', formData);\n}",
    app: "Cursor",
    time: "12:32 PM",
    bucket: "today",
  },
  {
    id: "t4",
    kind: "prose",
    text: "Following up on yesterday's conversation about the design system tokens — I think we should consolidate the spacing scale before we ship the next theme.",
    app: "Gmail",
    time: "6:18 PM",
    bucket: "yesterday",
  },
  {
    id: "t5",
    kind: "code",
    language: "typescript",
    text: "interface User {\n  id: string;\n  email: string;\n  createdAt: Date;\n}",
    app: "VS Code",
    time: "4:42 PM",
    bucket: "yesterday",
  },
  {
    id: "t6",
    kind: "prose",
    text: "Thanks for the thorough review. A few responses inline — for the caching question, I think we can punt on it until we see actual production traffic, since the read patterns might surprise us.",
    app: "GitHub",
    time: "2:08 PM",
    bucket: "yesterday",
  },
  {
    id: "t7",
    kind: "code",
    language: "sql",
    text: "SELECT user_id, COUNT(*) as sessions\nFROM events\nWHERE created_at > NOW() - INTERVAL '7 days'\nGROUP BY user_id;",
    app: "DataGrip",
    time: "11:30 AM",
    bucket: "yesterday",
  },
];

export const dictionary: DictionaryEntry[] = [
  { id: "d1", word: "Antonio", pronunciation: "an-TOH-nee-oh", category: "names", lastUsed: "2 min ago" },
  { id: "d2", word: "Tauri", pronunciation: "TOW-ree", category: "technical", lastUsed: "1 hr ago" },
  { id: "d3", word: "useState", pronunciation: "use STATE", category: "technical", lastUsed: "3 hr ago" },
  { id: "d4", word: "Anthropic", pronunciation: "an-THROW-pik", category: "names", lastUsed: "5 hr ago" },
  { id: "d5", word: "JSX", pronunciation: "J-S-X", category: "acronyms", lastUsed: "yesterday" },
  { id: "d6", word: "kebab-case", pronunciation: "ke-BOB case", category: "technical", lastUsed: "2 days ago" },
  { id: "d7", word: "Deepgram", pronunciation: "DEEP-gram", category: "names", lastUsed: "3 days ago" },
  { id: "d8", word: "TypeScript", pronunciation: "TYPE-script", category: "technical", lastUsed: "1 wk ago" },
];

export const snippets: Snippet[] = [
  {
    id: "s1",
    trigger: "snippet email opener",
    preview: "Hi [name],\nHope you're having a great week. Following up on our last conversation...",
    uses: 14,
    lastUsed: "2 min ago",
  },
  {
    id: "s2",
    trigger: "snippet meeting recap",
    preview: "Quick recap of today's meeting:\n1. Decisions: ...\n2. Action items: ...",
    uses: 6,
    lastUsed: "1 day ago",
  },
  {
    id: "s3",
    trigger: "snippet PR description",
    preview: "## What changed\n## Why\n## Testing\n## Screenshots",
    uses: 22,
    lastUsed: "3 hr ago",
  },
  {
    id: "s4",
    trigger: "snippet signoff",
    preview: "Thanks,\nAntonio",
    uses: 38,
    lastUsed: "12 min ago",
  },
  {
    id: "s5",
    trigger: "snippet daily standup",
    preview: "Yesterday: ...\nToday: ...\nBlockers: none",
    uses: 8,
    lastUsed: "yesterday",
  },
  {
    id: "s6",
    trigger: "snippet code review",
    preview: "A few small things — overall looks good. Let me know what you think about the inline comments.",
    uses: 11,
    lastUsed: "4 days ago",
  },
];
