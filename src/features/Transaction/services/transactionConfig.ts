export interface Threshold {
  min: number;
  max: number;
  name: string;
  color: [number, number, number];
}

export interface SolutionConfig {
  denoise_processing?: boolean;
  denoise_strength?: number;
  edge_strength?: string;
  boost_strength?: string;
  is_body_tilting_compensation?: boolean;
  laa?: Threshold;
  haa_1?: Threshold;
  haa_2?: Threshold;
}

export interface ConfigProps {
  config?: SolutionConfig;
  setGetConfig: (factory: () => () => SolutionConfig) => void;
}

// Slider positions 0–10 do not follow a linear scale.
export const denoiseStrengths = [
  0, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 1,
] as const;

export function strengthLevel(value: number) {
  const index = denoiseStrengths.findIndex(strength => strength === value);
  return index === -1 ? undefined : index;
}

export function formatStrength(level: number) {
  return (level * 0.1).toPrecision(1);
}
