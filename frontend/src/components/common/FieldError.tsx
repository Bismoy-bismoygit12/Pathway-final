'use client';

import React from 'react';

/** Small red helper text shown under a form field when Zod validation fails. */
export const FieldError: React.FC<{ message?: string; id?: string }> = ({ message, id }) =>
  message ? (
    <p id={id} role="alert" className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
      {message}
    </p>
  ) : null;

/** Extra classes for an input that has an error. */
export const errorRing = (hasError: boolean) => (hasError ? ' border-rose-400 focus:ring-rose-300' : '');
