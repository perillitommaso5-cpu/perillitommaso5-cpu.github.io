// results.json is written by GitHub Actions after the tests pass, just before publishing.
fetch('results.json', { cache: 'no-store' })
  .then((answer) => answer.json())
  .then(({ date, passed, url }) => {
    if (!date || !passed) return;
    const line = document.querySelector('.last-run');
    const day = new Intl.DateTimeFormat(document.querySelector('.lang [lang="it"][aria-pressed="true"]') ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' }).format(new Date(date));
    line.textContent = `Last test run before publishing: ${day}. ${passed} tests passed. `;
    if (url) {
      const link = document.createElement('a');
      link.href = url;
      link.textContent = 'See the run';
      line.append(link);
    }
    line.hidden = false;
  })
  .catch(() => {});
