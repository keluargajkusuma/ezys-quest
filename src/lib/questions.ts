import bank from '@/data/questions.json';
import type { Question } from './types';
import type { TopicRef } from './rules';

/** The whole bank, for parents. Includes questions with status 'hidden', which Ezy does not get. */
export const QUESTION_BANK: Question[] = (bank as { questions: Question[] }).questions.filter(
  (q) => q.status !== 'rejected',
);

/** What Ezy sees in topics, quizzes and daily quests. */
export const QUESTIONS: Question[] = QUESTION_BANK.filter((q) => q.status !== 'hidden');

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
