export function contentEstimate(model, student) {
  if (!model?.length || !student?.length || model.includes(null) || student.includes(null)) return null;
  let previous = Array.from({ length: student.length + 1 }, (_, index) => index);
  for (const [modelIndex, character] of model.entries()) {
    const next = [modelIndex + 1];
    for (const [studentIndex, other] of student.entries()) {
      next.push(Math.min(previous[studentIndex + 1] + 1, next[studentIndex] + 1,
        previous[studentIndex] + (character === other ? 0 : 1)));
    }
    previous = next;
  }
  const edits = previous[student.length];
  const length = Math.max(model.length, student.length);
  return { edits, length, ratio: 1 - edits / length };
}
