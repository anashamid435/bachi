import { GUEST_POSITIONS } from '@/app/_shared/lib/hooks/useGuestSpotlight';
import styles from './guestSpotlight.module.scss';

interface GuestSceneProps {
  /** Index of the guest wearing the gold party hat, once chosen. */
  target: number | null;
}

// Scene units: 100 wide × 62.5 tall (16:10).
const HEAD_Y = [37, 35, 38, 34.5, 37.5, 35.5, 38] as const;

/** Bulbs spaced along a sagging string between two points. */
const bulbs = (y0: number, sag: number, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    return { x: t * 100, y: y0 + sag * 4 * t * (1 - t) };
  });

const UPPER = bulbs(3.5, 6, 21);
const LOWER = bulbs(11, 4.5, 15);

/** String lights and a row of guests at a party, drawn as one SVG. */
export const GuestScene = ({ target }: GuestSceneProps) => (
  <svg className={styles.scene} viewBox="0 0 100 62.5" aria-hidden="true">
    <path d="M0 3.5 Q50 15.5 100 3.5" className={styles.wire} />
    <path d="M0 11 Q50 20 100 11" className={styles.wire} />
    {[...UPPER, ...LOWER].map((bulb, i) => (
      <circle
        key={i}
        cx={bulb.x}
        cy={bulb.y}
        r={0.55}
        className={styles.bulb}
        style={{ animationDelay: `${(i % 7) * 0.35}s` }}
      />
    ))}

    {GUEST_POSITIONS.map((x, i) => {
      const headY = HEAD_Y[i];
      return (
        <g key={x} className={styles.guest}>
          <path
            d={`M${x - 6.5} 62.5 Q${x - 6.5} ${headY + 7} ${x} ${headY + 6} Q${x + 6.5} ${headY + 7} ${x + 6.5} 62.5 Z`}
          />
          <circle cx={x} cy={headY} r={3.3} />
          {target === i && (
            <g className={styles.hat}>
              <path d={`M${x - 2.6} ${headY - 2.3} L${x + 2.6} ${headY - 2.3} L${x} ${headY - 9.5} Z`} />
              <circle cx={x} cy={headY - 9.8} r={0.9} />
            </g>
          )}
        </g>
      );
    })}
  </svg>
);
