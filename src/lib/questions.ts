import bank from '@/data/questions.json';
import type { Question } from './types';
import type { TopicRef } from './rules';

export const QUESTIONS: Question[] = (bank as { questions: Question[] }).questions.filter(
  (q) => q.status !== 'rejected',
);

export const SUBJECTS = ['Maths', 'Science', 'English', 'Arabic'] as const;

export const TOPICS: TopicRef[] = QUESTIONS.reduce<TopicRef[]>((acc, q) => {
  if (!acc.some((t) => t.topic === q.topic)) acc.push({ subject: q.subject, topic: q.topic });
  return acc;
}, []);

export function questionsFor(topic: string): Question[] {
  return QUESTIONS.filter((q) => q.topic === topic);
}

/** Short label for a topic, e.g. "Number: integers, powers and roots" -> "Number". */
export function shortTopic(topic: string): string {
  return topic.split(':')[0];
}

/** Full topic name for lists. Reading topics are told apart by their passage: "Reading: The last lap". */
export function topicName(topic: string): string {
  return topic.replace(/^Reading comprehension: /, 'Reading: ');
}
