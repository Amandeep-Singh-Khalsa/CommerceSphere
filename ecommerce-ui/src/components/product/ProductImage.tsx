import { Box, Skeleton } from '@mui/material';
import { useState } from 'react';
import { Product, ProductSearchResult } from '../../types/product';
import { getProductImage, getProductImageAlt } from '../../utils/productImages';

export function ProductImage({
  product,
  rounded = false
}: {
  product: Product | ProductSearchResult;
  rounded?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        aspectRatio: '4 / 3',
        bgcolor: 'grey.100',
        borderRadius: rounded ? 2 : 0
      }}
    >
      {!loaded ? (
        <Skeleton
          variant="rectangular"
          animation="wave"
          sx={{ position: 'absolute', inset: 0, height: '100%' }}
        />
      ) : null}
      <Box
        component="img"
        src={getProductImage(product)}
        alt={getProductImageAlt(product)}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        sx={{
          width: '100%',
          height: '100%',
          display: 'block',
          objectFit: 'cover',
          opacity: loaded ? 1 : 0,
          transform: loaded ? 'scale(1)' : 'scale(1.015)',
          transition: 'opacity 220ms ease, transform 360ms ease'
        }}
      />
    </Box>
  );
}
