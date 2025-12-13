import React from "react";

const SelectContext = React.createContext(null);

function useSelectContext() {
  const ctx = React.useContext(SelectContext);
  if (!ctx) {
    throw new Error("Select components must be used within a Select parent");
  }
  return ctx;
}

export function Select({ children, value: controlledValue, defaultValue = "", onValueChange }) {
  const [open, setOpen] = React.useState(false);
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const [itemLabels, setItemLabels] = React.useState({});
  const containerRef = React.useRef(null);

  const isControlled = controlledValue !== undefined && controlledValue !== null;
  const value = isControlled ? controlledValue : uncontrolledValue;

  const registerItem = React.useCallback((itemValue, label) => {
    setItemLabels((prev) => {
      if (prev[itemValue] === label) return prev;
      return { ...prev, [itemValue]: label };
    });
  }, []);

  const handleSelect = React.useCallback(
    (newValue) => {
      if (!isControlled) setUncontrolledValue(newValue);
      onValueChange?.(newValue);
      setOpen(false);
    },
    [isControlled, onValueChange]
  );

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const selectedLabel =
    value !== undefined && value !== null ? itemLabels[value] : undefined;

  const contextValue = React.useMemo(
    () => ({
      open,
      setOpen,
      value,
      selectedLabel,
      onSelect: handleSelect,
      registerItem,
    }),
    [open, value, selectedLabel, handleSelect, registerItem]
  );

  return (
    <SelectContext.Provider value={contextValue}>
      <div className="relative" ref={containerRef}>
        {children}
      </div>
    </SelectContext.Provider>
  );
}

export function SelectTrigger({ children, className = "", ...props }) {
  const { open, setOpen } = useSelectContext();

  return (
    <button
      type="button"
      aria-haspopup="listbox"
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      {...props}
      className={`w-full border p-2 rounded-lg bg-white text-left flex items-center justify-between ${className}`}
    >
      <span className="truncate">{children}</span>
      <span className="ml-2 text-gray-500 text-xs">v</span>
    </button>
  );
}

export function SelectContent({ children, className = "" }) {
  const { open } = useSelectContext();
  if (!open) return null;

  return (
    <div
      className={`absolute z-20 mt-1 w-full border rounded-lg bg-white shadow ${className}`}
      role="listbox"
    >
      {children}
    </div>
  );
}

export function SelectItem({ children, value, className = "" }) {
  const { onSelect, registerItem, value: selectedValue } = useSelectContext();

  const label = React.useMemo(
    () =>
      React.Children.toArray(children)
        .map((child) =>
          typeof child === "string" || typeof child === "number" ? child : ""
        )
        .join("")
        .trim() || String(value),
    [children, value]
  );

  React.useEffect(() => {
    registerItem(value, label);
  }, [registerItem, value, label]);

  const isSelected = selectedValue === value;

  return (
    <div
      role="option"
      aria-selected={isSelected}
      onClick={() => onSelect(value)}
      className={`p-2 hover:bg-gray-100 cursor-pointer ${
        isSelected ? "bg-gray-50 font-semibold" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function SelectValue({ placeholder, className = "" }) {
  const { selectedLabel } = useSelectContext();
  return (
    <span className={`text-gray-700 ${className}`}>
      {selectedLabel ?? placeholder}
    </span>
  );
}
