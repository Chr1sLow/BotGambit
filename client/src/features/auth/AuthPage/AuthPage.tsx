import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { MIN_PASSWORD_LENGTH } from '@botgambit/shared';
import { useMe, useSignIn } from '../../../api/auth.ts';
import { Button } from '../../../components/Button/Button.tsx';
import { ErrorNote } from '../../../components/ErrorNote/ErrorNote.tsx';
import { Panel } from '../../../components/Panel/Panel.tsx';
import { TextField } from '../../../components/TextField/TextField.tsx';
import { safeNext } from '../../../lib/safeNext.ts';
import { useDocumentTitle } from '../../../lib/useDocumentTitle.ts';
import styles from './AuthPage.module.scss';

export interface AuthPageProps {
  mode: 'signin' | 'signup';
}

const TEXT = {
  signin: {
    title: 'Sign in',
    action: 'Sign in',
    question: 'New here?',
    link: 'Create an account',
    other: '/signup',
  },
  signup: {
    title: 'Create your account',
    action: 'Create account',
    question: 'Already have an account?',
    link: 'Sign in',
    other: '/signin',
  },
};

export function AuthPage({ mode }: AuthPageProps) {
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const me = useMe();
  const signIn = useSignIn(mode === 'signin' ? 'login' : 'register');
  const text = TEXT[mode];
  useDocumentTitle(text.title);

  if (me.data) return <Navigate to={safeNext(params.get('next'))} replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    signIn.mutate({ email, password });
  };

  return (
    <Panel title={text.title} headingLevel={1}>
      <form className={styles.form} onSubmit={submit}>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          required
          minLength={mode === 'signup' ? MIN_PASSWORD_LENGTH : undefined}
          hint={mode === 'signup' ? `At least ${MIN_PASSWORD_LENGTH} characters` : undefined}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <ErrorNote message={signIn.error?.message} />
        <Button type="submit" variant="primary" size="large" disabled={signIn.isPending}>
          {text.action}
        </Button>
      </form>
      <p className={styles.other}>
        {text.question} <Link to={{ pathname: text.other, search: params.toString() }}>{text.link}</Link>
      </p>
    </Panel>
  );
}
