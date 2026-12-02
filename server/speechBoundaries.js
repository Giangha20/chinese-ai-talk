const entities = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" };

function locateBoundaries(text, events, type) {
  const ranges = [];
  let cursor = 0;
  const ordered = events.filter(event => event?.Type === type)
    .sort((a, b) => a.Data?.Offset - b.Data?.Offset);
  for (const { Data: data } of ordered) {
    if (typeof data?.text?.Text !== "string" || !Number.isFinite(data.Offset) ||
        data.Offset < 0 || !Number.isFinite(data.Duration) || data.Duration <= 0) continue;
    const word = data.text.Text.replace(/&(?:amp|lt|gt|quot|apos);/g, entity => entities[entity]);
    if (!word) continue;
    const charIndex = text.indexOf(word, cursor);
    if (charIndex < 0) continue;
    cursor = charIndex + word.length;
    // Edge reports time in 100 ns ticks. JS string offsets match Web Speech's UTF-16 indices.
    ranges.push({
      start: data.Offset / 10_000_000,
      end: (data.Offset + data.Duration) / 10_000_000,
      charIndex,
      charLength: word.length
    });
  }
  return ranges;
}

export function speechBoundaries(text, events) {
  const words = locateBoundaries(text, events, "WordBoundary");
  const sentences = locateBoundaries(text, events, "SentenceBoundary")
    .filter(sentence => !words.some(word => word.start < sentence.end && word.end > sentence.start));
  return [...words, ...sentences].sort((a, b) => a.start - b.start);
}
