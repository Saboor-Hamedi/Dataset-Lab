import React from "react";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, id }) => {
  return (
    <button
      id={id}
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[18px] w-8 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
        checked ? "bg-blue-600" : "bg-zinc-800"
      }`}
    >
      <span
        className={`pointer-events-none absolute top-[2px] left-[2px] inline-block h-3.5 w-3.5 transform rounded-full bg-zinc-300 shadow-sm transition duration-200 ease-in-out ${
          checked ? "translate-x-3.5 bg-white" : "translate-x-0"
        }`}
      />
    </button>
  );
};
