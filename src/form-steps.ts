import {useEffect, useRef} from 'react';

/**
 * Gives each form step its own history entry, at the same address, so that the
 * phone's back button returns to the previous step instead of leaving the form.
 */
export function useFormSteps(step: number, onStep: (step: number) => void) {
  const handler = useRef(onStep); handler.current = onStep;
  useEffect(() => {
    const url = window.location.href;
    window.history.replaceState({...window.history.state, formStep: step, formPrevious: null}, '');
    const restore = (event: PopStateEvent) => {
      if (window.location.href === url && typeof event.state?.formStep === 'number') handler.current(event.state.formStep);
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  return (next: number) => {
    const state = window.history.state;
    if (state?.formStep === next) return handler.current(next);
    if (state?.formPrevious === next) return window.history.back();
    window.history.pushState({formStep: next, formPrevious: state?.formStep ?? null}, '');
    handler.current(next);
  };
}
