import {
  Accordion,
  AccordionContent,
  AccordionItemWithContext,
  AccordionTrigger,
} from '@/app/_shared/components/ui/accordion/accordion';
import type { HelpTopic } from '@/app/_shared/components/marketing/help/helpFaqs';
import styles from './helpFaqGroup.module.scss';

interface HelpFaqGroupProps {
  topic: HelpTopic;
}

/** One topic: its title and question count (sticky on desktop) beside its questions. */
export const HelpFaqGroup = ({ topic }: HelpFaqGroupProps) => {
  const headingId = `${topic.id}-heading`;

  return (
    <section id={topic.id} className={styles.group} aria-labelledby={headingId}>
      <div className={styles.head}>
        <h2 id={headingId} className={styles.heading}>
          {topic.title}
        </h2>
        <p className={styles.count}>{topic.faqs.length} questions</p>
      </div>

      <Accordion allowMultiple className={styles.faqs}>
        {topic.faqs.map(({ question, answer }, index) => (
          <AccordionItemWithContext
            key={question}
            id={`${topic.id}-${index}`}
            className={styles.item}
          >
            <AccordionTrigger className={styles.trigger}>{question}</AccordionTrigger>
            <AccordionContent>
              <p className={styles.answer}>{answer}</p>
            </AccordionContent>
          </AccordionItemWithContext>
        ))}
      </Accordion>
    </section>
  );
};
