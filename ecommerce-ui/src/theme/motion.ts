export const motion = {
  duration: {
    fast: 150,
    normal: 220,
    slow: 360
  },
  easing: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    emphasized: 'cubic-bezier(0.2, 0, 0, 1)'
  },
  transition(properties: string | string[], duration = 220) {
    const props = Array.isArray(properties) ? properties : [properties];
    return props
      .map((property) => `${property} ${duration}ms ${motion.easing.standard}`)
      .join(', ');
  }
};
