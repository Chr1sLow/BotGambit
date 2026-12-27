import styles from './PageSkeleton.module.scss';

export interface PageSkeletonProps {
  label: string;
}

export function PageSkeleton({ label }: PageSkeletonProps) {
  return (
    <div role="status" aria-label={label} className={styles.skeleton}>
      <span />
      <span />
      <span />
    </div>
  );
}
