/**
 * Font assets. Manrope carries the interface and display type; JetBrains Mono
 * carries prices and figures. Put `fontVariables` on <html> so globals.css can
 * map --font-sans and --font-mono to them.
 */
import { JetBrains_Mono, Manrope } from 'next/font/google';

export const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
  display: 'swap',
});

export const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  display: 'swap',
});

export const fontVariables = `${manrope.variable} ${jetbrainsMono.variable}`;
