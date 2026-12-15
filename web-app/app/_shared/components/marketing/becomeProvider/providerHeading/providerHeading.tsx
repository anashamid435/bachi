import type { ReactNode } from 'react';
import { SectionHeading } from '@/app/_shared/components/marketing/sectionHeading/sectionHeading';
import styles from './providerHeading.module.scss';

interface ProviderHeadingProps {
  id: string;
  eyebrow: string;
  title: ReactNode;
  lede: ReactNode;
}

/**
 * The shared SectionHeading, tuned to the live site's section headings
 * (40px title, 16px lede, 12px gap, tertiary eyebrow). See the module for why.
 */
export const ProviderHeading = ({ id, eyebrow, title, lede }: ProviderHeadingProps) => (
  <SectionHeading id={id} eyebrow={eyebrow} title={title} lede={lede} className={styles.heading} />
);
