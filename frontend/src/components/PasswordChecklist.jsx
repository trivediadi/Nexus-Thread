import { Check } from 'lucide-react';
import { PASSWORD_RULES } from '../utils/passwordRules';

function PasswordChecklist({ password = '' }) {
  return (
    <ul className="mt-2.5 space-y-1" aria-label="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const passed = rule.test(password);
        return (
          <li
            key={rule.key}
            className={`flex items-center gap-2 text-xs transition-colors ${
              passed ? 'text-highlight' : 'text-muted'
            }`}
          >
            {passed ? (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <span
                className="mx-[3px] inline-block h-2 w-2 shrink-0 rounded-full border border-muted/60"
                aria-hidden="true"
              />
            )}
            <span>{rule.label}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default PasswordChecklist;
