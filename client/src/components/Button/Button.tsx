import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.scss';

/** One `primary` per screen. `quiet` has no background until it is pointed at. */
export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
/** `icon` is a square for a button that shows only an icon. Give it an `aria-label`. */
export type ButtonSize = 'medium' | 'large' | 'icon';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant = 'secondary', size = 'medium', type = 'button', ...rest }: ButtonProps) {
  return <button {...rest} type={type} className={styles.button} data-variant={variant} data-size={size} />;
}
