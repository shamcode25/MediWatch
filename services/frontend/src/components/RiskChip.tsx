import { Chip } from '@mui/material';
import type { RiskTier } from '../types/common';

const colors: Record<RiskTier, { bg: string; color: string }> = {
  LOW: { bg: 'rgba(90, 216, 166, 0.2)', color: '#1E8E5F' },
  MEDIUM: { bg: 'rgba(255, 193, 7, 0.2)', color: '#B28704' },
  HIGH: { bg: 'rgba(239, 83, 80, 0.2)', color: '#C62828' },
  CRITICAL: { bg: 'rgba(183, 28, 28, 0.25)', color: '#8E0000' },
};

export const RiskChip = ({ tier }: { tier?: RiskTier }) => {
  if (!tier) {
    return <Chip label="N/A" size="small" />;
  }
  const palette = colors[tier];
  return <Chip label={tier} size="small" sx={{ backgroundColor: palette.bg, color: palette.color }} />;
};
