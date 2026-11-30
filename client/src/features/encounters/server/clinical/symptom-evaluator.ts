export function evaluateSymptomStatus(
  notes: { body: string; recordedAt?: string }[] | undefined,
  activeKeywords: string[],
  resolvedKeywords: string[]
): boolean {
  if (!notes || notes.length === 0) return false

  // Progress notes are ordered desc by recordedAt (newest first).
  // We inspect each note from newest to oldest.
  for (const note of notes) {
    const text = (note.body || '').toLowerCase()

    // Check if resolved keywords are in this note
    const hasResolved = resolvedKeywords.some((kw) => text.includes(kw))

    // Check if active keywords are present outside of resolved phrases
    let cleaned = text
    for (const kw of resolvedKeywords) {
      cleaned = cleaned.replaceAll(kw, ' ')
    }
    const hasActive = activeKeywords.some((kw) => cleaned.includes(kw))

    // If the latest note mentioning this symptom indicates it is resolved, treat as resolved
    if (hasResolved && !hasActive) {
      return false
    }
    // If the latest note mentioning this symptom indicates it is active, treat as active
    if (hasActive) {
      return true
    }
  }

  return false
}

export const EDEMA_ACTIVE_KEYWORDS = ['phù', 'sưng chân', 'edema', 'sưng mắt cá', 'sưng mu bàn chân']
export const EDEMA_RESOLVED_KEYWORDS = [
  'hết phù',
  'không còn phù',
  'không phù',
  'phù thoái lui',
  'phù giảm hoàn toàn',
  'hết sưng chân',
  'hết sưng mắt cá',
  'không sưng',
  'không còn sưng',
  'hết tích nước',
]

export const COUGH_ACTIVE_KEYWORDS = ['ho khan', 'ho kéo dài', 'ho nhiều', 'ho rũ rượi']
export const COUGH_RESOLVED_KEYWORDS = ['hết ho', 'không còn ho', 'không ho', 'dứt cơn ho', 'bớt ho hoàn toàn']

export const MYALGIA_ACTIVE_KEYWORDS = ['đau cơ', 'mỏi cơ', 'tiêu cơ', 'nhức cơ']
export const MYALGIA_RESOLVED_KEYWORDS = ['hết đau cơ', 'không còn đau cơ', 'hết mỏi cơ', 'không đau cơ']

export const HYPO_ACTIVE_KEYWORDS = ['hạ đường', 'tụt đường', 'vã mồ hôi', 'run tay', 'bủn rủn', 'đói lả', 'chóng mặt do đói']
export const HYPO_RESOLVED_KEYWORDS = [
  'hết tụt đường',
  'hết hạ đường',
  'đường huyết ổn định',
  'hết run tay',
  'hết bủn rủn',
  'không còn hạ đường',
  'không còn tụt đường',
]
