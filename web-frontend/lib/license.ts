// License verification stub for web version
// In a web application, license verification would typically be handled by the backend

export async function verifyLicense(licenseKey: string, fingerprint: string): Promise<boolean> {
  // For web version, license verification should be handled by the backend API
  // This is a stub that always returns true for now
  // TODO: Implement backend API call for license verification
  console.warn('License verification not implemented for web version. This should be handled by the backend.');
  return true;
}

export function getStoredLicense(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('licenseKey');
}

export function isLicenseActivated(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('licenseActivated') === 'true';
}

