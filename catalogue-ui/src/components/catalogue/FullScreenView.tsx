import { useEffect, useRef, type ReactNode } from 'react';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

type FullScreenViewProps = {
  label: string;
  /** Another view is open on top: hide this one and keep focus out of it. */
  covered?: boolean;
  background: string;
  onBack: () => void;
  backLabel?: string;
  /** Shown beside the Back button, in the space it leaves. */
  header?: ReactNode;
  children: ReactNode;
};

/**
 * A full-screen page over the library, used instead of a dialog on phones, tablets
 * and TV boxes. Focus starts on Back, so a remote's arrow keys begin at the top, and
 * returns to what opened the view when it closes.
 */
export function FullScreenView({
  label,
  covered = false,
  background,
  onBack,
  backLabel = 'Back',
  header,
  children,
}: FullScreenViewProps) {
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const opener = document.activeElement;
    backRef.current?.focus();

    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <Box
      component="section"
      aria-label={label}
      inert={covered}
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: (theme) => theme.zIndex.drawer,
        overflowY: 'auto',
        overscrollBehavior: 'contain',
        background,
        color: 'white',
        visibility: covered ? 'hidden' : 'visible',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 12,
          left: 12,
          right: header ? 16 : undefined,
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 2.5,
        }}
      >
        <Button
          ref={backRef}
          variant="contained"
          color="inherit"
          startIcon={<ArrowBack />}
          onClick={onBack}
          sx={{
            flexShrink: 0,
            color: '#111',
            background: 'rgba(255,255,255,.9)',
            '&.Mui-focusVisible': { outline: '3px solid white', outlineOffset: 2 },
          }}
        >
          {backLabel}
        </Button>
        {header ? <Box sx={{ flex: 1, minWidth: 0 }}>{header}</Box> : null}
      </Box>
      {children}
    </Box>
  );
}
