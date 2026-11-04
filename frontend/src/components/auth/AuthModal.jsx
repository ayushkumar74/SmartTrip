import React from 'react';
import { useAuth } from '../../context/AuthContext';
import UnifiedAuth from './UnifiedAuth';

/**
 * AuthModal
 *
 * Renders the unified MakeMyTrip-inspired authentication experience:
 * - Phone-first OTP flow with electric inputs and auto-advancing digit boxes
 * - Split-panel layout with the 3-image travel carousel and synchronized copy
 * - Icon-only Google Sign-In with official Google Identity Services popup
 * - Profile completion step (name only) for new users
 * - Direct access to dashboard for existing users upon OTP verification
 */
export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, authModalConfig } = useAuth();

  if (!isAuthModalOpen) return null;

  return (
    <UnifiedAuth
      isModal={true}
      onClose={closeAuthModal}
      initialConfig={authModalConfig}
    />
  );
}
