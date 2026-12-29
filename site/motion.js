// Drawings appear when the visitor reaches them. Nothing moves for people who ask for less motion.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
      target.classList.replace('wait', 'go');
      seen.unobserve(target);
    });
  }, { threshold: 0.35 });
  document.querySelectorAll('.panel svg, .explore .arch').forEach((drawing) => {
    drawing.classList.add('wait');
    seen.observe(drawing);
  });
}
