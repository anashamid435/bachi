import { HELP_TOPICS } from '@/app/_shared/components/marketing/help/helpFaqs';
import { HelpFaqGroup } from '@/app/_shared/components/marketing/help/helpFaqGroup/helpFaqGroup';
import { HelpTopicCards } from '@/app/_shared/components/marketing/help/helpTopicCards/helpTopicCards';
import styles from './helpQuestions.module.scss';

/** The topic cards, then every topic's questions. */
export const HelpQuestions = () => (
  <section id="questions" className={styles.section} aria-label="Questions and answers">
    <div className="container">
      <HelpTopicCards topics={HELP_TOPICS} />
      {HELP_TOPICS.map((topic) => (
        <HelpFaqGroup key={topic.id} topic={topic} />
      ))}
    </div>
  </section>
);
