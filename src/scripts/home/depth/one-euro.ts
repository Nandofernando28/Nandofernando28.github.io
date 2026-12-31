/** Filtro One Euro: quita el temblor en reposo sin añadir retraso al moverse. */
export function createOneEuro(minCutoff: number, beta: number) {
  let value: number | undefined;
  let speed = 0;
  let last = 0;
  const alpha = (cutoff: number, dt: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));

  return (input: number, seconds: number): number => {
    if (value === undefined) {
      value = input;
      last = seconds;
      return value;
    }
    const dt = Math.max(seconds - last, 1 / 240);
    last = seconds;
    speed += ((input - value) / dt - speed) * alpha(1, dt);
    value += (input - value) * alpha(minCutoff + beta * Math.abs(speed), dt);
    return value;
  };
}
