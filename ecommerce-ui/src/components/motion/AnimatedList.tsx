import { Box, BoxProps } from '@mui/material';
import { ReactNode } from 'react';
import { motion } from '../../theme/motion';

interface AnimatedListProps extends BoxProps {
  children: ReactNode;
  delayStep?: number;
}

export function AnimatedList({ children, delayStep = 45, sx, ...props }: AnimatedListProps) {
  return (
    <Box {...props} sx={sx}>
      {Array.isArray(children)
        ? children.map((child, index) => (
            <Box
              key={index}
              sx={{
                height: '100%',
                animation: `slideUp ${motion.duration.normal}ms ${motion.easing.standard} ${
                  index * delayStep
                }ms both`
              }}
            >
              {child}
            </Box>
          ))
        : children}
    </Box>
  );
}
