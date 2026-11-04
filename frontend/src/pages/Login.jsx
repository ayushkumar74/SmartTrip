import React from 'react';
import UnifiedAuth from '../components/auth/UnifiedAuth';

export default function Login({
  isModal = false,
  onClose,
  initialConfig,
}) {
  return (
    <UnifiedAuth
      isModal={isModal}
      onClose={onClose}
      initialConfig={initialConfig}
    />
  );
}