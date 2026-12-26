const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('revealed');
    observer.unobserve(entry.target);
  }
});

document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
