import { images } from '@/shared/assets/images';
import styles from './home.module.scss';

/** Day 1 placeholder: the admin screens are built from Day 2 of the plan. */
export const HomePage = () => (
  <main className={styles.page}>
    <div className={styles.card}>
      <img src={images.bachiWordmark} alt="Bachi" className={styles.logo} width={160} height={81} />
      <p className={styles.eyebrow}>Admin panel</p>
      <h1 className={styles.title}>Bachi Admin</h1>
      <p className={styles.body}>
        The admin panel is being set up. Sign-in, settings and the audit log
        arrive over the coming days.
      </p>
    </div>
  </main>
);
