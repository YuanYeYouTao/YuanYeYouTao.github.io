// A local clock, independent of the visitor's manual choice of season.
export function daylight(date: Date) {
  const hour = date.getHours() + date.getMinutes() / 60;
  const ramp = (x: number) => {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
  };
  const night = ramp((Math.abs(hour - 12) - 5.5) / 2.75);
  const dawn = ramp(1 - Math.abs(hour - 6.5) / 2.75);
  const dusk = ramp(1 - Math.abs(hour - 18) / 2.6);
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  let occasion = '';
  if (day === 723) occasion = 'yuki';
  if ((day === 812 && hour >= 19) || (day === 813 && hour < 5)) occasion = 'shower';
  if ((day === 1231 && hour >= 20) || (day === 101 && hour < 5)) occasion = 'new-year';
  return { night, dawn, dusk, occasion };
}

export function lightSky(root: HTMLElement, date: Date) {
  const { night, dawn, dusk, occasion } = daylight(date);
  for (const [name, value] of Object.entries({ night, dawn, dusk })) {
    root.style.setProperty('--' + name, value.toFixed(4));
  }
  if (occasion === root.dataset.occasion) return;
  if (occasion) root.dataset.occasion = occasion;
  else delete root.dataset.occasion;
}
