export type Candidate = {
  id: string; slug: string; title: string; topic: string; topic_id: string;
  difficulty: string; estimated_minutes: number; status: string; confidence: number | null;
  wrong_attempts: number; verified: boolean; due: boolean; blocked: boolean;
  topic_errors: number; topic_verified: number;
};
export type Pick = Candidate & { reason: string };

export function recommend(rows: Candidate[], minutes: number, limit = 5): Pick[] {
  const scored = rows.filter(row => !row.blocked && row.estimated_minutes <= minutes &&
    (row.due || !['mastered','solved'].includes(row.status))).map(row => {
    let score = row.difficulty === 'Easy' ? 16 : row.topic_verified >= 2 ? 20 : 0;
    let reason = 'Build fluency with a foundation exercise.';
    if (row.topic_errors > 0) {
      score += Math.min(row.topic_errors, 8) * 2;
      reason = 'Revisit a topic where earlier attempts needed another try.';
    }
    if (row.topic_verified >= 2 && row.difficulty !== 'Easy') {
      reason = 'Extend a topic with two or more verified solves.';
    }
    if (row.status === 'attempted') { score += 24; reason = 'Continue an exercise you already started.'; }
    if (row.status === 'stuck' || (row.confidence !== null && row.confidence <= 2)) {
      score += 32; reason = 'Return to a problem you marked difficult.';
    }
    if (row.due || row.status === 'needs_revision') { score += 70; reason = 'Your next recall session is due.'; }
    return { row, reason, score };
  });
  return scored.sort((a,b) => b.score - a.score || a.row.estimated_minutes - b.row.estimated_minutes ||
    a.row.slug.localeCompare(b.row.slug)).slice(0,limit).map(({row,reason}) => ({...row,reason}));
}

export function reviewInterval(rating: number, count: number): number {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw Error('Invalid recall rating');
  if (rating <= 2) return 1;
  return Math.min(45, [0,0,0,2,4,7][rating] * (1 + Math.min(Math.max(0,count),8)));
}
export const coaches = {
  concept: ['Concept tutor','Build intuition with a concrete example.'],
  hint: ['Socratic hints','Work through one question at a time.'],
  java: ['Java coach','Turn a dry run into an implementation.'],
  debug: ['Debugger','Isolate the first unexpected result.'],
  complexity: ['Complexity coach','Count operations and auxiliary space.'],
  revision: ['Revision planner','Plan the next recall exercise.'],
  interview: ['Interview simulator','Practice explaining a decision aloud.'],
  analyst: ['Learning analyst','Choose practice using saved activity.']
} as const;
export type Coach = keyof typeof coaches;
export function isCoach(value: unknown): value is Coach {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(coaches,value);
}
export const hintLabels = ['Clarify the problem','Identify the pattern','Choose an approach','Outline pseudocode','Implement one step','Request a reference solution'];
export function guidance(coach: Coach, level: number, topic: string, recommendation: string, prompt: string): string {
  const subject = topic || 'the exercise';
  const questions = [
    'Write one input and its expected output. Which detail of the specification determines that output?',
    'Trace a second example by hand. Which piece of information do you reuse from the previous step?',
    'Describe the work one iteration must finish. What must be true before the next iteration begins?',
    'Write three short lines of pseudocode: initialize your state, update it for one element, and return the final result.',
    'Implement just one iteration. Trace the smallest valid input and compare each variable with your dry run.'
  ];
  if (coach === 'hint') return level === 6 ? 'A generated reference requires an original exercise, an explicit request and a configured model. Compare your implementation with a hand-worked example in the meantime.' : questions[Math.max(0,Math.min(4,level-1))];
  if (coach === 'java') return 'Write the Java method signature first. Choose an accumulator type, initialize it before the loop, and update it once per element. For an int[] input, trace the loop with new int[]{4, 4} on paper. Which variable should survive both iterations?';
  if (coach === 'debug') {
    if (/<=\s*\w+\.length\b/.test(prompt)) return 'Check the upper bound on the indexed loop. When i equals the array length, which index will your code read? Trace a one-element array before changing the condition.';
    return 'Choose the smallest input where expected and actual output differ. Write each iteration as (index, value, state). At which row does the implementation first diverge from your dry run?';
  }
  if (coach === 'complexity') return 'Let n be the input length. Count how often the innermost operation runs for n and 2n, then list every extra collection you allocate. Which allocations grow with n?';
  if (coach === 'revision') return 'Close the editor and recall the approach from memory. Record the step you could not reconstruct, then rate your recall in the revision queue. '+recommendation;
  if (coach === 'analyst') return recommendation || 'Save an attempt and mark your confidence in the problem workspace. The practice queue uses these observations to choose your next exercise.';
  if (coach === 'interview') return 'Begin with a clarifying question. Propose a baseline approach, choose an edge case, and explain how you would verify the output. Follow-up: which assumption would break if the input doubled in size?';
  return 'For '+subject+', start with a three-element example. Identify the input, the state you must remember, and the result. Predict the state after each element, then explain why each change was needed.';
}
