'use client';

import { useState } from 'react';

type ToastProps = {
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive';
};

export function useToast() {
  const [toasts, setToasts] = useState<ToastProps[]>([]);

  const toast = (props: ToastProps) => {
    // In a real app, this would show a toast UI and auto-dismiss
    // Since we're mocking to resolve the build error, we just log it for now
    console.log('Toast:', props.title, props.description);
    setToasts((prev) => [...prev, props]);
  };

  return { toast, toasts };
}
