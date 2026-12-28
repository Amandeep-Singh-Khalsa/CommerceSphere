import { Box, BoxProps } from '@mui/material';
import { ReactNode } from 'react';
import { motion } from '../../theme/motion';

interface SlideUpProps extends BoxProps {
  children: ReactNode;
  delay?: number;
}

export function SlideUp({ children, delay = 0, sx, ...props }: SlideUpProps) {
  return (
    <Box
      {...props}
      sx={{
        animation: `slideUp ${motion.duration.normal}ms ${motion.easing.standard} ${delay}ms both`,
        ...sx
      }}
    >
      {children}
    </Box>
  );
}
