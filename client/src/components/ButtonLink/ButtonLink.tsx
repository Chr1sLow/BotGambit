import { Link, type LinkProps } from 'react-router';
import type { ButtonSize, ButtonVariant } from '../Button/Button.tsx';
import styles from '../Button/Button.module.scss';

export interface ButtonLinkProps extends Omit<LinkProps, 'className'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** A link that looks like a Button. */
export function ButtonLink({ variant = 'secondary', size = 'medium', ...rest }: ButtonLinkProps) {
  return <Link {...rest} className={styles.button} data-variant={variant} data-size={size} />;
}
