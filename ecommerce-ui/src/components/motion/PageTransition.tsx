import { Box, BoxProps } from '@mui/material';
import { ReactNode } from 'react';

export function PageTransition({ children, sx, ...props }: BoxProps & { children: ReactNode }) {
  return (
    <Box
      sx={{
        animation: 'pageEnter 220ms cubic-bezier(0.2, 0, 0, 1) both',
        '@media (prefers-reduced-motion: reduce)': {
          animation: 'none'
        },
        ...sx
      }}
      {...props}
    >
      {children}
    </Box>
  );
}
