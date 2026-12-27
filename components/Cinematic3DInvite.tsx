import React from 'react';
import { type Scene3DPresetId } from '../types/cinematic3d';
import { type InviteData } from '../types/invite';
import { Dream3DExperience } from './dream3d/Dream3DExperience';

interface Cinematic3DInviteProps {
  invite: InviteData;
  presetId?: Scene3DPresetId;
  isDemo?: boolean;
  fullscreenModal?: boolean;
  onBack?: () => void;
  onUseThisDesign?: (presetId: Scene3DPresetId) => void;
}

/**
 * Unified entry point for all 10 completely distinct, ultra-luxury 3D cinematic wedding
 * invitation experiences (01 Royal Golden Palace Gate through 10 Ultra-Luxury Royal Dream).
 */
export const Cinematic3DInvite: React.FC<Cinematic3DInviteProps> = ({
  invite,
  presetId,
  isDemo = false,
  onBack,
  onUseThisDesign,
}) => {
  const resolvedPresetId = (presetId || invite.scene3DPreset || 'grand-courtyard-arch') as Scene3DPresetId;

  return (
    <Dream3DExperience
      invite={invite}
      presetId={resolvedPresetId}
      isDemo={isDemo}
      onBack={onBack}
      onUseThisDesign={onUseThisDesign}
    />
  );
};
