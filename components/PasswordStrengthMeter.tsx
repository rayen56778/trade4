
import React, { useMemo } from 'react';

interface PasswordStrengthMeterProps {
  password?: string;
}

const getStrength = (pass: string) => {
  let score = 0;
  if (!pass) return 0;
  
  // Award points for different criteria
  if (pass.length >= 8) score++;
  if (pass.length >= 12) score++;
  if (/[A-Z]/.test(pass)) score++;
  if (/[a-z]/.test(pass)) score++;
  if (/\d/.test(pass)) score++;
  if (/[^A-Za-z0-9]/.test(pass)) score++;

  return Math.min(score, 4); // Cap score at 4 for 4 bars
};

const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({ password = '' }) => {
  const strength = useMemo(() => getStrength(password), [password]);

  const strengthLevels = [
    { label: 'Very Weak', color: 'bg-red-500' },
    { label: 'Weak', color: 'bg-orange-500' },
    { label: 'Medium', color: 'bg-yellow-500' },
    { label: 'Strong', color: 'bg-lime-500' },
    { label: 'Very Strong', color: 'bg-green-500' },
  ];
  
  const currentLevel = strengthLevels[strength] || strengthLevels[0];
  if (password.length < 8 && password.length > 0) {
    currentLevel.label = "Too short";
    currentLevel.color = "bg-red-500";
  } else if (password.length === 0) {
    return null;
  }
  
  const score = password.length < 8 ? 0 : strength;

  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1.5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              index < score ? currentLevel.color : 'bg-brand-surface-light'
            }`}
          />
        ))}
      </div>
      <p className={`text-xs mt-1 font-medium ${
          score === 0 ? 'text-red-500' :
          score === 1 ? 'text-orange-500' :
          score === 2 ? 'text-yellow-500' :
          score === 3 ? 'text-lime-500' : 'text-green-500'
      }`}>
        {currentLevel.label}
      </p>
    </div>
  );
};

export default PasswordStrengthMeter;
