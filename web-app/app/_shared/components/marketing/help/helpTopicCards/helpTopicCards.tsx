import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import type { HelpTopic } from '@/app/_shared/components/marketing/help/helpFaqs';
import styles from './helpTopicCards.module.scss';

interface HelpTopicCardsProps {
  topics: HelpTopic[];
}

/** The row of topic cards at the top of the help centre; each jumps to its group. */
export const HelpTopicCards = ({ topics }: HelpTopicCardsProps) => (
  <nav aria-label="Help topics">
    <ul className={styles.topics}>
      {topics.map(({ id, title, summary, icon: Icon }, index) => (
        <Reveal key={id} as="li" delay={index * 60} className={styles.item}>
          <a href={`#${id}`} className={styles.link}>
            <Icon className={styles.icon} size={24} strokeWidth={1.5} aria-hidden="true" />
            <span className={styles.title}>{title}</span>
            <span className={styles.summary}>{summary}</span>
          </a>
        </Reveal>
      ))}
    </ul>
  </nav>
);
